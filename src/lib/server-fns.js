import { createServerFn, createServerOnlyFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireUser } from "@/lib/auth-middleware";
import { getDb } from "@/lib/db.server";
import { computeLeaderboard, isRevealed, resolvePhase } from "@/lib/scoring";

const asArray = (value) => (Array.isArray(value) ? value : value?.items || []);

export async function currentEdition(db, editionId) {
  if (editionId) {
    try {
      return await db.entities.Edition.get(editionId);
    } catch {
      return null;
    }
  }
  const flagged = asArray(await db.entities.Edition.filter({ is_current: true }, { limit: 1 }))[0];
  if (flagged) return flagged;
  return asArray(await db.entities.Edition.filter({}, { sort: "-created_date", limit: 1 }))[0] || null;
}

export async function ensureParticipant(db, user) {
  const existing = asArray(await db.entities.Participant.filter({ user_id: user.id }, { limit: 1 }))[0];
  if (existing) return existing;
  const displayName = user.full_name || (user.email || "Participante").split("@")[0];
  return db.entities.Participant.create({ user_id: user.id, display_name: displayName, avatar_url: "" });
}

// Server-only: it touches SQLite through `getDb()`. Wrapping it keeps the
// `db.server` import out of the client bundle even though this module also
// exports server functions that the client imports.
export const loadState = createServerOnlyFn(async (_context, editionId) => {
  const db = getDb();
  const edition = await currentEdition(db, editionId);
  if (!edition) return { db, edition: null, categories: [], nominees: [], predictions: [], participants: [] };

  const [categories, nominees, predictions, participants] = await Promise.all([
    db.entities.Category.filter({ edition_id: edition.id }, { sort: "order_index", limit: 200 }).then(asArray),
    db.entities.Nominee.filter({ edition_id: edition.id }, { sort: "order_index", limit: 2000 }).then(asArray),
    db.entities.Prediction.filter({ edition_id: edition.id }, { limit: 5000 }).then(asArray),
    db.entities.Participant.list().then(asArray),
  ]);

  return { db, edition, categories, nominees, predictions, participants };
});

const editionSummary = (edition) => ({
  id: edition.id,
  name: edition.name,
  year: edition.year,
  tagline: edition.tagline || "",
  event_datetime: edition.event_datetime,
  predictions_deadline: edition.predictions_deadline,
  status: edition.status || "upcoming",
});

export function lastAnnouncedCategory(categories) {
  const announced = categories
    .filter((c) => c.winner_nominee_id && c.announced_at)
    .sort((a, b) => new Date(b.announced_at) - new Date(a.announced_at));
  if (!announced.length) return null;
  const c = announced[0];
  return { id: c.id, categoryName: c.name, nomineeName: c.winner_nominee_name || "", at: c.announced_at, points: c.points || 0 };
}

export const getHome = createServerFn({ method: "POST" })
  .middleware([requireUser])
  .validator(z.object({}).optional())
  .handler(async ({ context }) => {
    const { db, edition, categories, nominees, predictions, participants } = await loadState(context);
    if (!edition) return { edition: null, isAdmin: context.user.role === "admin" };

    const participant = await ensureParticipant(db, context.user);
    const phase = resolvePhase(edition, categories);
    const revealed = isRevealed(edition);
    const rows = computeLeaderboard({ participants, categories, predictions });
    const mine = predictions.filter((p) => p.user_id === context.user.id);
    const goty = categories.find((c) => c.is_goty) || null;

    return {
      edition: editionSummary(edition),
      phase,
      revealed,
      isAdmin: context.user.role === "admin",
      participant: { id: participant.id, display_name: participant.display_name, avatar_url: participant.avatar_url || "" },
      stats: {
        participants: participants.length,
        selected: mine.length,
        total: categories.length,
        announced: categories.filter((c) => c.winner_nominee_id).length,
      },
      goty: goty
        ? {
            id: goty.id,
            name: goty.name,
            points: goty.points || 5,
            winnerNomineeId: revealed ? goty.winner_nominee_id || null : null,
            nominees: nominees
              .filter((n) => n.category_id === goty.id)
              .map((n) => ({ id: n.id, name: n.name, subtitle: n.subtitle || "", image_url: n.image_url || "" })),
          }
        : null,
      myGotyPick: goty ? mine.find((p) => p.category_id === goty.id)?.nominee_id || null : null,
      categories: categories.map((c) => ({
        id: c.id,
        name: c.name,
        points: c.points || 1,
        nomineeCount: nominees.filter((n) => n.category_id === c.id).length,
        announced: !!c.winner_nominee_id,
      })),
      leaderboard: rows.slice(0, 6).map(({ picks, ...row }) => row),
      lastAnnounced: lastAnnouncedCategory(categories),
    };
  });

export const getBallot = createServerFn({ method: "POST" })
  .middleware([requireUser])
  .validator(z.object({}).optional())
  .handler(async ({ context }) => {
    const { db, edition, categories, nominees, predictions } = await loadState(context);
    if (!edition) return { edition: null, categories: [], selectedCount: 0, total: 0 };

    const participant = await ensureParticipant(db, context.user);
    const phase = resolvePhase(edition, categories);
    const revealed = isRevealed(edition);
    const submitted = !!participant.ballot_submitted_at;
    const mine = predictions.filter((p) => p.user_id === context.user.id);
    const mineByCategory = new Map(mine.map((p) => [p.category_id, p.nominee_id]));

    return {
      edition: editionSummary(edition),
      phase,
      revealed,
      blocked: !!participant.blocked,
      submitted,
      submittedAt: participant.ballot_submitted_at || null,
      canEdit: phase === "voting" && !participant.blocked && !submitted,
      categories: categories.map((c) => ({
        id: c.id,
        name: c.name,
        description: c.description || "",
        points: c.points || 1,
        is_goty: !!c.is_goty,
        winnerNomineeId: revealed ? c.winner_nominee_id || null : null,
        myNomineeId: mineByCategory.get(c.id) || null,
        nominees: nominees
          .filter((n) => n.category_id === c.id)
          .map((n) => ({ id: n.id, name: n.name, subtitle: n.subtitle || "", image_url: n.image_url || "" })),
      })),
      selectedCount: mine.length,
      total: categories.length,
    };
  });

export const submitBallot = createServerFn({ method: "POST" })
  .middleware([requireUser])
  .validator(
    z.object({
      picks: z
        .array(z.object({ categoryId: z.string(), nomineeId: z.string() }))
        .min(1)
        .max(200),
    }),
  )
  .handler(async ({ data, context }) => {
    const db = getDb();
    const edition = await currentEdition(db);
    if (!edition) throw Object.assign(new Error("Nenhuma edição aberta."), { status: 404 });

    const categories = asArray(await db.entities.Category.filter({ edition_id: edition.id }, { limit: 200 }));
    if (!categories.length) throw Object.assign(new Error("A edição ainda não tem categorias."), { status: 400 });
    if (resolvePhase(edition, categories) !== "voting") {
      throw Object.assign(new Error("A votação já foi encerrada."), { status: 403 });
    }

    const participant = await ensureParticipant(db, context.user);
    if (participant.blocked) throw Object.assign(new Error("Seu acesso ao bolão está bloqueado."), { status: 403 });
    if (participant.ballot_submitted_at) {
      throw Object.assign(
        new Error("Sua votação já foi enviada. Alterações apenas com autorização da administração."),
        { status: 403 },
      );
    }

    const nominees = asArray(await db.entities.Nominee.filter({ edition_id: edition.id }, { limit: 2000 }));
    const nomineeById = new Map(nominees.map((n) => [n.id, n]));
    const pickByCategory = new Map(data.picks.map((pick) => [pick.categoryId, pick.nomineeId]));

    const missing = categories.filter((category) => !pickByCategory.get(category.id));
    if (missing.length) {
      throw Object.assign(
        new Error(`Escolha um indicado em todas as categorias (${missing.length} pendente(s)).`),
        { status: 400 },
      );
    }

    const records = categories.map((category) => {
      const nominee = nomineeById.get(pickByCategory.get(category.id));
      if (!nominee || nominee.category_id !== category.id) {
        throw Object.assign(new Error(`Indicado inválido em "${category.name}".`), { status: 400 });
      }
      return {
        edition_id: edition.id,
        category_id: category.id,
        category_name: category.name,
        nominee_id: nominee.id,
        nominee_name: nominee.name,
        user_id: context.user.id,
        participant_id: participant.id,
      };
    });

    await db.entities.Prediction.deleteMany({ edition_id: edition.id, user_id: context.user.id });
    await db.entities.Prediction.bulkCreate(records);
    const submittedAt = new Date().toISOString();
    await db.entities.Participant.update(participant.id, { ballot_submitted_at: submittedAt });

    return { ok: true, submitted: true, submittedAt, selectedCount: records.length };
  });

export const getLeaderboard = createServerFn({ method: "POST" })
  .middleware([requireUser])
  .validator(z.object({ editionId: z.string().optional() }).optional())
  .handler(async ({ data, context }) => {
    const { edition, categories, predictions, participants } = await loadState(context, data?.editionId);
    if (!edition) return { edition: null, rows: [], revealed: false, announced: 0, total: 0 };

    const rows = computeLeaderboard({ participants, categories, predictions });
    const me = rows.find((r) => r.user_id === context.user.id) || null;

    return {
      edition: editionSummary(edition),
      phase: resolvePhase(edition, categories),
      revealed: isRevealed(edition),
      announced: categories.filter((c) => c.winner_nominee_id).length,
      total: categories.length,
      rows: rows.map(({ picks, ...row }) => row),
      me,
      lastAnnounced: lastAnnouncedCategory(categories),
    };
  });

export const getLive = createServerFn({ method: "POST" })
  .middleware([requireUser])
  .validator(z.object({}).optional())
  .handler(async ({ context }) => {
    const { edition, categories, nominees, predictions, participants } = await loadState(context);
    if (!edition) return { edition: null, categories: [], rows: [], revealed: false };

    const revealed = isRevealed(edition);
    const rows = computeLeaderboard({ participants, categories, predictions });
    const nameByUser = new Map(participants.map((p) => [p.user_id, p.display_name || "Participante"]));

    const liveCategories = categories.map((category) => {
      const picks = predictions.filter((p) => p.category_id === category.id);
      const hits = [];
      const misses = [];
      if (revealed && category.winner_nominee_id) {
        for (const pick of picks) {
          const name = nameByUser.get(pick.user_id);
          if (!name) continue;
          if (pick.nominee_id === category.winner_nominee_id) hits.push(name);
          else misses.push(name);
        }
      }
      return {
        id: category.id,
        name: category.name,
        points: category.points || 1,
        order_index: category.order_index || 0,
        winner: category.winner_nominee_id
          ? { id: category.winner_nominee_id, name: category.winner_nominee_name || "" }
          : null,
        announced_at: category.announced_at || null,
        nominees: nominees
          .filter((n) => n.category_id === category.id)
          .map((n) => ({ id: n.id, name: n.name, image_url: n.image_url || "", subtitle: n.subtitle || "" })),
        hits: hits.sort((a, b) => a.localeCompare(b, "pt-BR")),
        misses: misses.sort((a, b) => a.localeCompare(b, "pt-BR")),
      };
    });

    return {
      edition: editionSummary(edition),
      phase: resolvePhase(edition, categories),
      revealed,
      announced: categories.filter((c) => c.winner_nominee_id).length,
      total: categories.length,
      rows: rows.map(({ picks, ...row }) => row),
      categories: liveCategories,
      lastAnnounced: lastAnnouncedCategory(categories),
    };
  });

export const getFinalResult = createServerFn({ method: "POST" })
  .middleware([requireUser])
  .validator(z.object({ editionId: z.string().optional() }).optional())
  .handler(async ({ data, context }) => {
    const { edition, categories, nominees, predictions, participants } = await loadState(context, data?.editionId);
    if (!edition) return { edition: null, rows: [], results: [] };

    const rows = computeLeaderboard({ participants, categories, predictions });
    const announced = categories.filter((c) => c.winner_nominee_id);
    const nameById = new Map(nominees.map((n) => [n.id, n.name]));
    const bestAccuracy = [...rows].filter((r) => r.decided >= 3).sort((a, b) => b.accuracy - a.accuracy)[0] || null;

    return {
      edition: editionSummary(edition),
      phase: resolvePhase(edition, categories),
      revealed: isRevealed(edition),
      complete: categories.length > 0 && announced.length === categories.length,
      announced: announced.length,
      total: categories.length,
      rows: rows.map(({ picks, ...row }) => row),
      gotyWinners: rows.filter((r) => r.gotyHit).map((r) => r.name),
      bestAccuracy: bestAccuracy ? { name: bestAccuracy.name, accuracy: bestAccuracy.accuracy, hits: bestAccuracy.hits } : null,
      totalPoints: rows.reduce((sum, r) => sum + r.points, 0),
      results: [...categories]
        .sort((a, b) => (a.order_index || 0) - (b.order_index || 0))
        .map((c) => ({
          id: c.id,
          name: c.name,
          points: c.points || 1,
          winner: c.winner_nominee_name || (c.winner_nominee_id ? nameById.get(c.winner_nominee_id) : "") || "",
          announced_at: c.announced_at || null,
        })),
    };
  });

export const getEditions = createServerFn({ method: "POST" })
  .middleware([requireUser])
  .validator(z.object({}).optional())
  .handler(async ({ context }) => {
    const db = getDb();
    const editions = asArray(await db.entities.Edition.filter({}, { sort: "-year", limit: 30 }));
    if (!editions.length) return { editions: [] };

    const enriched = await Promise.all(
      editions.map(async (edition) => {
        const [categories, predictions, participants] = await Promise.all([
          db.entities.Category.filter({ edition_id: edition.id }, { limit: 200 }).then(asArray),
          db.entities.Prediction.filter({ edition_id: edition.id }, { limit: 5000 }).then(asArray),
          db.entities.Participant.list().then(asArray),
        ]);
        const rows = computeLeaderboard({ participants, categories, predictions });
        const champion = rows.find((r) => r.points > 0) || null;
        return {
          id: edition.id,
          name: edition.name,
          year: edition.year,
          tagline: edition.tagline || "",
          event_datetime: edition.event_datetime,
          is_current: !!edition.is_current,
          phase: resolvePhase(edition, categories),
          announced: categories.filter((c) => c.winner_nominee_id).length,
          total: categories.length,
          participants: rows.filter((r) => Object.keys(r.picks).length > 0).length,
          champion: champion ? { name: champion.name, points: champion.points } : null,
        };
      }),
    );

    return { editions: enriched };
  });

export const getProfile = createServerFn({ method: "POST" })
  .middleware([requireUser])
  .validator(z.object({ userId: z.string().optional() }).optional())
  .handler(async ({ data, context }) => {
    const db = getDb();
    const targetUserId = data?.userId || context.user.id;
    const isMe = targetUserId === context.user.id;
    const isAdmin = context.user.role === "admin";

    const participants = asArray(await db.entities.Participant.list());
    let participant = participants.find((p) => p.user_id === targetUserId) || null;

    if (!participant && isMe) {
      participant = await ensureParticipant(db, context.user);
      participants.push(participant);
    }

    if (!participant) {
      const users = asArray(await db.entities.User.list());
      const user = users.find((u) => u.id === targetUserId);
      if (!user) return { participant: null, isMe, isAdmin, email: "", stats: null, history: [] };
      const name = user.full_name || (user.email || "").split("@")[0];
      participants.push({ id: `pending-${user.id}`, user_id: user.id, display_name: name, avatar_url: "" });
      participant = { id: null, display_name: name, avatar_url: "", blocked: false, created_date: user.created_date || null };
    }

    const editions = asArray(await db.entities.Edition.filter({}, { sort: "-year", limit: 20 }));
    const history = [];
    const stats = {
      editionsPlayed: 0,
      totalPoints: 0,
      hits: 0,
      misses: 0,
      accuracy: 0,
      titles: 0,
      bestPosition: null,
      bestEdition: "",
    };

    for (const edition of editions) {
      const predictions = asArray(await db.entities.Prediction.filter({ edition_id: edition.id }, { limit: 5000 }));
      const mine = predictions.filter((p) => p.user_id === targetUserId);
      if (!mine.length) continue;

      const categories = asArray(
        await db.entities.Category.filter({ edition_id: edition.id }, { sort: "order_index", limit: 200 }),
      );
      const rows = computeLeaderboard({ participants, categories, predictions });
      const row = rows.find((r) => r.user_id === targetUserId);
      const revealed = isRevealed(edition) || isMe || isAdmin;

      const picks = revealed
        ? mine.map((p) => {
            const category = categories.find((c) => c.id === p.category_id);
            return {
              categoryName: category?.name || p.category_name || "",
              points: category?.points || 1,
              nomineeName: p.nominee_name || "",
              winnerName: category?.winner_nominee_name || "",
              correct: category?.winner_nominee_id ? category.winner_nominee_id === p.nominee_id : null,
            };
          })
        : [];

      const entry = {
        editionId: edition.id,
        editionName: edition.name,
        year: edition.year,
        isCurrent: !!edition.is_current,
        phase: resolvePhase(edition, categories),
        revealed,
        selected: mine.length,
        total: categories.length,
        points: row?.points || 0,
        position: row?.position || 0,
        tied: !!row?.tied,
        hits: row?.hits || 0,
        misses: row?.misses || 0,
        accuracy: row?.accuracy || 0,
        picks,
      };
      history.push(entry);

      stats.editionsPlayed += 1;
      stats.totalPoints += entry.points;
      stats.hits += entry.hits;
      stats.misses += entry.misses;
      if (entry.position === 1 && entry.hits + entry.misses > 0) stats.titles += 1;
      if (entry.hits + entry.misses > 0 && (stats.bestPosition === null || entry.position < stats.bestPosition)) {
        stats.bestPosition = entry.position;
        stats.bestEdition = entry.editionName;
      }
    }

    const decided = stats.hits + stats.misses;
    stats.accuracy = decided ? Math.round((stats.hits / decided) * 100) : 0;

    return {
      participant: {
        id: participant.id,
        display_name: participant.display_name,
        avatar_url: participant.avatar_url || "",
        blocked: !!participant.blocked,
        since: participant.created_date || null,
      },
      isMe,
      isAdmin,
      email: isMe ? context.user.email : "",
      stats,
      history,
    };
  });

export const getMembers = createServerFn({ method: "POST" })
  .middleware([requireUser])
  .validator(z.object({}).optional())
  .handler(async ({ context }) => {
    const db = getDb();
    const [participantsRaw, users, editions, current] = await Promise.all([
      db.entities.Participant.list().then(asArray),
      db.entities.User.list().then(asArray),
      db.entities.Edition.filter({}, { sort: "-year", limit: 20 }).then(asArray),
      currentEdition(db),
    ]);

    const participants = [...participantsRaw];
    const known = new Set(participants.map((p) => p.user_id));
    for (const user of users) {
      if (known.has(user.id)) continue;
      participants.push({
        id: `pending-${user.id}`,
        user_id: user.id,
        display_name: user.full_name || (user.email || "").split("@")[0],
        avatar_url: "",
      });
    }

    const agg = new Map();
    for (const edition of editions) {
      const predictions = asArray(await db.entities.Prediction.filter({ edition_id: edition.id }, { limit: 5000 }));
      if (!predictions.length) continue;
      const categories = asArray(
        await db.entities.Category.filter({ edition_id: edition.id }, { sort: "order_index", limit: 200 }),
      );
      const rows = computeLeaderboard({ participants, categories, predictions });
      const isCurrent = current?.id === edition.id;
      const phase = resolvePhase(edition, categories);

      for (const row of rows) {
        const picks = Object.keys(row.picks).length;
        if (!picks) continue;
        const entry = agg.get(row.user_id) || { editions: 0, points: 0, hits: 0, best: null, current: null };
        entry.editions += 1;
        entry.points += row.points;
        entry.hits += row.hits;
        if (row.hits + row.misses > 0) entry.best = entry.best === null ? row.position : Math.min(entry.best, row.position);
        if (isCurrent) entry.current = { points: row.points, position: row.position, selected: picks, phase };
        agg.set(row.user_id, entry);
      }
    }

    const members = participants
      .map((p) => {
        const entry = agg.get(p.user_id) || {};
        return {
          userId: p.user_id,
          name: p.display_name || "Participante",
          avatar_url: p.avatar_url || "",
          isMe: p.user_id === context.user.id,
          editions: entry.editions || 0,
          totalPoints: entry.points || 0,
          hits: entry.hits || 0,
          best: entry.best ?? null,
          current: entry.current || null,
        };
      })
      .sort(
        (a, b) =>
          (b.current?.points || 0) - (a.current?.points || 0) ||
          b.totalPoints - a.totalPoints ||
          a.name.localeCompare(b.name, "pt-BR"),
      );

    return {
      members,
      meUserId: context.user.id,
      editionName: current?.name || "",
      editionYear: current?.year || null,
    };
  });

export const saveProfile = createServerFn({ method: "POST" })
  .middleware([requireUser])
  .validator(
    z.object({
      displayName: z.string().min(2, "Informe um nome de exibição").max(40),
      avatarUrl: z.string().max(500).optional(),
    }),
  )
  .handler(async ({ data, context }) => {
    const db = getDb();
    const participant = await ensureParticipant(db, context.user);
    await db.entities.Participant.update(participant.id, {
      display_name: data.displayName.trim(),
      avatar_url: data.avatarUrl || "",
    });
    return { ok: true };
  });