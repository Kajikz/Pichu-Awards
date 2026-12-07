import { createServerFn, createServerOnlyFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireUser } from "@/lib/auth-middleware";
import { getDb } from "@/lib/db.server";
import { computeLeaderboard, isRevealed, resolvePhase } from "@/lib/scoring";
import { computeAndSyncEditionAwards, getEditionAwardsState } from "@/lib/awards-server";
import { SPECIAL_AWARDS, MEDAL_DEFINITIONS, areEditionAwardsRevealed, lockAwardsState } from "@/lib/awards";

const asArray = (value) => (Array.isArray(value) ? value : value?.items || []);

async function listSubmissions(db, editionId) {
  try {
    if (!db?.entities?.BallotSubmission) return [];
    return asArray(await db.entities.BallotSubmission.filter({ edition_id: editionId }, { limit: 2000 }));
  } catch {
    // Stale dev-server singleton (no entity/table yet) or legacy DB: don't
    // reuse the global participant flag, or a new edition inherits old submits.
    return [];
  }
}

function submissionByUser(submissions) {
  return new Map(asArray(submissions).map((s) => [s.user_id, s]));
}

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
  if (!edition) return { db, edition: null, categories: [], nominees: [], predictions: [], participants: [], submissions: [] };

  const [categories, nominees, predictions, participants, submissions] = await Promise.all([
    db.entities.Category.filter({ edition_id: edition.id }, { sort: "order_index", limit: 200 }).then(asArray),
    db.entities.Nominee.filter({ edition_id: edition.id }, { sort: "order_index", limit: 2000 }).then(asArray),
    db.entities.Prediction.filter({ edition_id: edition.id }, { limit: 5000 }).then(asArray),
    db.entities.Participant.list().then(asArray),
    listSubmissions(db, edition.id),
  ]);

  return { db, edition, categories, nominees, predictions, participants, submissions };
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
    const { db, edition, categories, nominees, predictions, participants, submissions } = await loadState(context);
    if (!edition) return { edition: null, isAdmin: context.user.role === "admin" };

    const participant = await ensureParticipant(db, context.user);
    const phase = resolvePhase(edition, categories);
    const revealed = isRevealed(edition);
    const rows = computeLeaderboard({ participants, categories, predictions });
    const mine = predictions.filter((p) => p.user_id === context.user.id);
    const goty = categories.find((c) => c.is_goty) || null;
    const submissionsByUser = submissionByUser(submissions);
    const mySubmission = submissionsByUser.get(context.user.id);
    const viewerSubmitted = !!mySubmission;
    const isAdmin = context.user.role === "admin";

    const ballotBoard = participants
      .map((p) => {
        const sub = submissionsByUser.get(p.user_id);
        const submitted = !!sub;
        const isMe = p.user_id === context.user.id;
        return {
          userId: p.user_id,
          name: p.display_name || "Participante",
          avatar_url: p.avatar_url || "",
          submitted,
          submittedAt: sub?.submitted_at || null,
          isMe,
          picksCount: predictions.filter((pred) => pred.user_id === p.user_id).length,
          canViewPicks: isMe || isAdmin || revealed || (viewerSubmitted && submitted),
        };
      })
      .sort(
        (a, b) =>
          Number(b.isMe) - Number(a.isMe) ||
          Number(b.submitted) - Number(a.submitted) ||
          a.name.localeCompare(b.name, "pt-BR"),
      );

    return {
      edition: editionSummary(edition),
      phase,
      revealed,
      isAdmin,
      participant: {
        id: participant.id,
        display_name: participant.display_name,
        avatar_url: participant.avatar_url || "",
        submitted: viewerSubmitted,
        submittedAt: mySubmission?.submitted_at || null,
      },
      stats: {
        participants: participants.length,
        selected: mine.length,
        submittedCount: ballotBoard.filter((p) => p.submitted).length,
        total: categories.length,
        announced: categories.filter((c) => c.winner_nominee_id).length,
      },
      ballotBoard,
      canSeeOthers: viewerSubmitted || revealed || isAdmin,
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
    const { db, edition, categories, nominees, predictions, participants, submissions } = await loadState(context);
    if (!edition) return { edition: null, categories: [], selectedCount: 0, total: 0 };

    const participant = await ensureParticipant(db, context.user);
    const phase = resolvePhase(edition, categories);
    const revealed = isRevealed(edition);
    const submissionsByUser = submissionByUser(submissions);
    const mySubmission = submissionsByUser.get(context.user.id);
    const submitted = !!mySubmission;
    const mine = predictions.filter((p) => p.user_id === context.user.id);
    const mineByCategory = new Map(mine.map((p) => [p.category_id, p.nominee_id]));
    const isAdmin = context.user.role === "admin";
    const canSeeOthers = revealed || submitted || isAdmin;
    const participantsByUserId = new Map(participants.map((p) => [p.user_id, p]));
    const submittedUserIds = new Set(submissions.map((s) => s.user_id));

    const myFavoriteByCategory = new Map(mine.map((p) => [p.category_id, !!p.is_favorite]));

    return {
      edition: editionSummary(edition),
      phase,
      revealed,
      blocked: !!participant.blocked,
      submitted,
      submittedAt: mySubmission?.submitted_at || null,
      deadline: edition.predictions_deadline || null,
      canEdit: phase === "voting" && !participant.blocked && !submitted,
      canSeeOthers,
      categories: categories.map((c) => ({
        id: c.id,
        name: c.name,
        description: c.description || "",
        points: c.points || 1,
        is_goty: !!c.is_goty,
        winnerNomineeId: revealed ? c.winner_nominee_id || null : null,
        myNomineeId: mineByCategory.get(c.id) || null,
        myFavorite: !!myFavoriteByCategory.get(c.id),
        nominees: nominees
          .filter((n) => n.category_id === c.id)
          .map((n) => {
            const votes = canSeeOthers
              ? predictions
                  .filter((p) => p.category_id === c.id && p.nominee_id === n.id && submittedUserIds.has(p.user_id))
                  .map((p) => {
                    const person = participantsByUserId.get(p.user_id);
                    if (!person) return null;
                    return {
                      userId: p.user_id,
                      name: person.display_name || "Participante",
                      avatar_url: person.avatar_url || "",
                      isMe: p.user_id === context.user.id,
                    };
                  })
                  .filter(Boolean)
                  .sort((a, b) => Number(b.isMe) - Number(a.isMe) || a.name.localeCompare(b.name, "pt-BR"))
              : [];
            return { id: n.id, name: n.name, subtitle: n.subtitle || "", image_url: n.image_url || "", votes };
          }),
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
        .array(z.object({ categoryId: z.string(), nomineeId: z.string(), isFavorite: z.boolean().optional() }))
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
    const existingSubmission = db?.entities?.BallotSubmission
      ? asArray(await db.entities.BallotSubmission.filter({ edition_id: edition.id, user_id: context.user.id }, { limit: 1 }))[0]
      : null;
    if (existingSubmission) {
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

    const pickMetaByCategory = new Map(data.picks.map((pick) => [pick.categoryId, pick]));
    const favoriteCategoryIds = new Set(data.picks.filter((p) => p.isFavorite).map((p) => p.categoryId));

    const records = categories.map((category) => {
      const pick = pickMetaByCategory.get(category.id);
      const nominee = nomineeById.get(pick?.nomineeId);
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
        is_favorite: favoriteCategoryIds.has(category.id),
      };
    });

    await db.entities.Prediction.deleteMany({ edition_id: edition.id, user_id: context.user.id });
    await db.entities.Prediction.bulkCreate(records);
    const submittedAt = new Date().toISOString();
    if (db?.entities?.BallotSubmission) {
      const existing = asArray(await db.entities.BallotSubmission.filter({ edition_id: edition.id, user_id: context.user.id }, { limit: 1 }))[0];
      if (existing) {
        await db.entities.BallotSubmission.update(existing.id, { submitted_at: submittedAt, participant_id: participant.id });
      } else {
        await db.entities.BallotSubmission.create({
          edition_id: edition.id,
          user_id: context.user.id,
          participant_id: participant.id,
          submitted_at: submittedAt,
        });
      }
    } else {
      // Legacy fallback for a hot-reloaded server that still has the old DB singleton.
      await db.entities.Participant.update(participant.id, { ballot_submitted_at: submittedAt });
    }

    return { ok: true, submitted: true, submittedAt, selectedCount: records.length };
  });

export const getLeaderboard = createServerFn({ method: "POST" })
  .middleware([requireUser])
  .validator(z.object({ editionId: z.string().optional() }).optional())
  .handler(async ({ data, context }) => {
    const { edition, categories, nominees, predictions, participants, submissions } = await loadState(context, data?.editionId);
    if (!edition) return { edition: null, rows: [], revealed: false, announced: 0, total: 0 };

    const rows = computeLeaderboard({ participants, categories, predictions });
    const me = rows.find((r) => r.user_id === context.user.id) || null;
    const submissionsByUser = submissionByUser(submissions);
    const viewerSubmitted = !!submissionsByUser.get(context.user.id);
    const revealed = isRevealed(edition);
    const isAdmin = context.user.role === "admin";
    const canSeeOthers = revealed || viewerSubmitted || isAdmin;
    const nomineesById = new Map(nominees.map((n) => [n.id, n]));

    return {
      edition: editionSummary(edition),
      phase: resolvePhase(edition, categories),
      revealed,
      announced: categories.filter((c) => c.winner_nominee_id).length,
      total: categories.length,
      rows: rows.map(({ picks, ...row }) => {
        const canSeeRow = canSeeOthers || row.user_id === context.user.id;
        const pickDetails = canSeeRow
          ? categories.map((category) => {
              const nomineeId = picks[category.id];
              if (!nomineeId) return null;
              const nominee = nomineesById.get(nomineeId);
              return {
                categoryId: category.id,
                categoryName: category.name,
                points: category.points || 1,
                nomineeName: nominee?.name || predictions.find((p) => p.user_id === row.user_id && p.category_id === category.id)?.nominee_name || "",
                winnerName: category.winner_nominee_name || "",
                correct: category.winner_nominee_id ? category.winner_nominee_id === nomineeId : null,
                announced: !!category.winner_nominee_id,
              };
            }).filter(Boolean)
          : [];
        return { ...row, picks: pickDetails, canSeePicks: canSeeRow };
      }),
      me: me
        ? {
            ...me,
            picks: categories
              .map((category) => {
                const nomineeId = me.picks[category.id];
                if (!nomineeId) return null;
                const nominee = nomineesById.get(nomineeId);
                return {
                  categoryId: category.id,
                  categoryName: category.name,
                  points: category.points || 1,
                  nomineeName: nominee?.name || "",
                  winnerName: category.winner_nominee_name || "",
                  correct: category.winner_nominee_id ? category.winner_nominee_id === nomineeId : null,
                  announced: !!category.winner_nominee_id,
                };
              })
              .filter(Boolean),
          }
        : null,
      lastAnnounced: lastAnnouncedCategory(categories),
      canSeeOthers,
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
      const categoryNominees = nominees
        .filter((n) => n.category_id === category.id)
        .map((n) => ({ id: n.id, name: n.name, image_url: n.image_url || "", subtitle: n.subtitle || "" }));
      const winnerNominee = category.winner_nominee_id
        ? categoryNominees.find((n) => n.id === category.winner_nominee_id)
        : null;
      return {
        id: category.id,
        name: category.name,
        points: category.points || 1,
        order_index: category.order_index || 0,
        winner: category.winner_nominee_id
          ? {
              id: category.winner_nominee_id,
              name: category.winner_nominee_name || winnerNominee?.name || "",
              image_url: winnerNominee?.image_url || "",
              subtitle: winnerNominee?.subtitle || "",
            }
          : null,
        announced_at: category.announced_at || null,
        nominees: categoryNominees,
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
    const { edition, categories, nominees, predictions, participants, submissions } = await loadState(context, data?.editionId);
    if (!edition) return { edition: null, rows: [], results: [] };

    const rows = computeLeaderboard({ participants, categories, predictions });
    const announced = categories.filter((c) => c.winner_nominee_id);
    const bestAccuracy = [...rows].filter((r) => r.decided >= 3).sort((a, b) => b.accuracy - a.accuracy)[0] || null;
    const submissionsByUser = submissionByUser(submissions);
    const viewerSubmitted = !!submissionsByUser.get(context.user.id);
    const revealed = isRevealed(edition);
    const isAdmin = context.user.role === "admin";
    const canSeeOthers = revealed || viewerSubmitted || isAdmin;
    const nomineesById = new Map(nominees.map((n) => [n.id, n]));
    const participantsByUserId = new Map(participants.map((p) => [p.user_id, p]));

    // Auto-sync awards for finished/live editions (idempotent) so resultado/cerimônia always has current grants
    const phase = resolvePhase(edition, categories);
    let awardsState = null;
    if (phase === "finished" || phase === "live" || announced.length > 0) {
      const db = getDb();
      await computeAndSyncEditionAwards(db, edition.id, { reason: "auto-result-view" }).catch(() => {});
      awardsState = await getEditionAwardsState(db, edition.id).catch(() => null);
    }
    // The public result page only reveals winners after the admin marks the
    // edition as "finished" — all categories announced is not enough.
    const awardsRevealed = areEditionAwardsRevealed(edition);
    const publicAwardsState = awardsRevealed ? awardsState : lockAwardsState(awardsState);

    return {
      edition: editionSummary(edition),
      phase,
      revealed,
      complete: categories.length > 0 && announced.length === categories.length,
      announced: announced.length,
      total: categories.length,
      rows: rows.map(({ picks, ...row }) => {
        const canSeeRow = canSeeOthers || row.user_id === context.user.id;
        const pickDetails = canSeeRow
          ? categories.map((category) => {
              const nomineeId = picks[category.id];
              if (!nomineeId) return null;
              const nominee = nomineesById.get(nomineeId);
              return {
                categoryId: category.id,
                categoryName: category.name,
                points: category.points || 1,
                nomineeName: nominee?.name || predictions.find((p) => p.user_id === row.user_id && p.category_id === category.id)?.nominee_name || "",
                winnerName: category.winner_nominee_name || "",
                correct: category.winner_nominee_id ? category.winner_nominee_id === nomineeId : null,
                announced: !!category.winner_nominee_id,
              };
            }).filter(Boolean)
          : [];
        return { ...row, picks: pickDetails, canSeePicks: canSeeRow };
      }),
      gotyWinners: rows.filter((r) => r.gotyHit).map((r) => r.name),
      bestAccuracy: bestAccuracy ? { name: bestAccuracy.name, accuracy: bestAccuracy.accuracy, hits: bestAccuracy.hits } : null,
      totalPoints: rows.reduce((sum, r) => sum + r.points, 0),
      awardsRevealed,
      awards: publicAwardsState?.awards || [],
      medals: publicAwardsState?.medals || [],
      awardStats: awardsRevealed ? awardsState?.stats || null : null,
      awardMeta: awardsRevealed ? awardsState?.meta || null : null,
      results: [...categories]
        .sort((a, b) => (a.order_index || 0) - (b.order_index || 0))
        .map((c) => {
          const categoryNominees = nominees
            .filter((n) => n.category_id === c.id)
            .sort((a, b) => (a.order_index || 0) - (b.order_index || 0) || (a.name || "").localeCompare(b.name || "", "pt-BR"));
          const catPreds = predictions.filter((p) => p.category_id === c.id);
          const announcedCategory = !!c.winner_nominee_id;
          const winnerNominee = c.winner_nominee_id ? nomineesById.get(c.winner_nominee_id) : null;
          const nomineeList = categoryNominees.map((n) => {
            const votes = catPreds
              .filter((p) => p.nominee_id === n.id)
              .map((p) => {
                const person = participantsByUserId.get(p.user_id);
                if (!person) return null;
                return {
                  userId: p.user_id,
                  name: person.display_name || "Participante",
                  avatar_url: person.avatar_url || "",
                  isMe: p.user_id === context.user.id,
                };
              })
              .filter(Boolean)
              .filter((v) => canSeeOthers || v.isMe)
              .sort((a, b) => (Number(b.isMe) - Number(a.isMe)) || a.name.localeCompare(b.name, "pt-BR"));
            return {
              id: n.id,
              name: n.name,
              image_url: n.image_url || "",
              subtitle: n.subtitle || "",
              isWinner: announcedCategory && c.winner_nominee_id === n.id,
              votes,
            };
          });
          const correctVoters = announcedCategory
            ? (nomineeList.find((n) => n.id === c.winner_nominee_id)?.votes || [])
            : [];
          return {
            id: c.id,
            name: c.name,
            points: c.points || 1,
            announced: announcedCategory,
            winner: winnerNominee
              ? {
                  id: winnerNominee.id,
                  name: winnerNominee.name || c.winner_nominee_name || "",
                  image_url: winnerNominee.image_url || "",
                  subtitle: winnerNominee.subtitle || "",
                }
              : c.winner_nominee_name
                ? { id: c.winner_nominee_id || "", name: c.winner_nominee_name, image_url: "", subtitle: "" }
                : null,
            announced_at: c.announced_at || null,
            nominees: nomineeList,
            correctVoters,
          };
        }),
      canSeeOthers,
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

    const [participants, editions, currentEditionRow] = await Promise.all([
      db.entities.Participant.list().then(asArray),
      db.entities.Edition.filter({}, { sort: "-year", limit: 20 }).then(asArray),
      currentEdition(db),
    ]);
    let participant = participants.find((p) => p.user_id === targetUserId) || null;

    if (!participant && isMe) {
      participant = await ensureParticipant(db, context.user);
      participants.push(participant);
    }

    if (!participant) {
      const users = asArray(await db.entities.User.list());
      const user = users.find((u) => u.id === targetUserId);
      if (!user) return { participant: null, isMe, isAdmin, email: "", stats: null, history: [], medals: [], specialAwards: [], currentAwardsRevealed: true };
      const name = user.full_name || (user.email || "").split("@")[0];
      participants.push({
        id: `pending-${user.id}`,
        user_id: user.id,
        display_name: name,
        avatar_url: "",
      });
      participant = {
        id: null,
        display_name: name,
        avatar_url: "",
        blocked: false,
        created_date: user.created_date || null,
      };
    }

    const currentSubmissions = currentEditionRow ? await listSubmissions(db, currentEditionRow.id) : [];
    const currentSubmissionsByUser = submissionByUser(currentSubmissions);
    const viewerSubmitted = !!currentSubmissionsByUser.get(context.user.id);
    const targetSubmitted = !!currentSubmissionsByUser.get(targetUserId);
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
      const deadlinePassed = isRevealed(edition);
      const revealed = isMe || isAdmin || deadlinePassed || (viewerSubmitted && targetSubmitted);
      const visibility = isMe
        ? "self"
        : isAdmin
          ? "admin"
          : deadlinePassed
            ? "deadline"
            : viewerSubmitted && targetSubmitted
              ? "mutual"
              : !viewerSubmitted
                ? "viewer_pending"
                : "target_pending";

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
        visibility,
        targetSubmitted,
        viewerSubmitted,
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

    // Include archived (pre-site) standings linked to this user.
    const [archiveSessions, archiveStandings] = await Promise.all([
      db.entities.ArchiveSession.list().then(asArray).catch(() => []),
      db.entities.ArchiveStanding.list().then(asArray).catch(() => []),
    ]);
    const standingsBySession = new Map();
    for (const row of archiveStandings) {
      if (!standingsBySession.has(row.session_id)) standingsBySession.set(row.session_id, []);
      standingsBySession.get(row.session_id).push(row);
    }
    const archiveHistory = [];
    for (const session of archiveSessions) {
      const rows = (standingsBySession.get(session.id) || []).sort(
        (a, b) => (b.points || 0) - (a.points || 0) || (a.order_index || 0) - (b.order_index || 0) || String(a.name || "").localeCompare(String(b.name || ""), "pt-BR"),
      );
      const index = rows.findIndex((row) => row.user_id === targetUserId);
      if (index === -1) continue;
      const row = rows[index];
      const position = index + 1;
      const isChampion = position === 1;
      const points = Number(row.points) || 0;
      stats.editionsPlayed += 1;
      stats.totalPoints += points;
      if (isChampion) stats.titles += 1;
      if (stats.bestPosition === null || position < stats.bestPosition) {
        stats.bestPosition = position;
        stats.bestEdition = session.name;
      }
      archiveHistory.push({
        editionId: `archive-${session.id}`,
        editionName: session.name,
        year: session.year,
        isCurrent: false,
        isArchive: true,
        phase: "finished",
        revealed: true,
        visibility: "archive",
        targetSubmitted: true,
        viewerSubmitted,
        selected: 0,
        total: 0,
        points,
        position,
        tied: rows.filter((r) => (Number(r.points) || 0) === points).length > 1,
        hits: 0,
        misses: 0,
        accuracy: 0,
        picks: [],
        note: session.note || "",
      });
    }
    archiveHistory.sort((a, b) => (b.year || 0) - (a.year || 0) || String(a.editionName).localeCompare(String(b.editionName), "pt-BR"));

    const decided = stats.hits + stats.misses;
    stats.accuracy = decided ? Math.round((stats.hits / decided) * 100) : 0;
    const current = history.find((entry) => entry.isCurrent) || null;
    const fullHistory = [...history, ...archiveHistory];

    const [medalGrants, awardGrants, allEditionsForNames] = await Promise.all([
      db.entities.MedalGrant.filter({ user_id: targetUserId }, { limit: 500 }).then(asArray).catch(() => []),
      db.entities.AwardGrant.filter({ user_id: targetUserId }, { limit: 500 }).then(asArray).catch(() => []),
      db.entities.Edition.filter({}, { sort: "-year", limit: 200 }).then(asArray).catch(() => []),
    ]);
    // Public profiles only show medals/awards from editions the admin already closed.
    const finishedEditionIds = new Set(
      allEditionsForNames.filter((e) => areEditionAwardsRevealed(e)).map((e) => e.id),
    );
    const activeMedals = medalGrants.filter((g) => !g.revoked && finishedEditionIds.has(g.edition_id));
    const activeAwards = awardGrants.filter((g) => !g.revoked && finishedEditionIds.has(g.edition_id));
    const currentAwardsRevealed = !currentEditionRow || areEditionAwardsRevealed(currentEditionRow);
    const editionName = (id) => allEditionsForNames.find((e) => e.id === id)?.name || "Edição";

    const medals = MEDAL_DEFINITIONS.map((def) => {
      const mine = activeMedals.filter((g) => g.medal_key === def.key);
      const latest = [...mine].sort((a, b) => String(b.granted_at || "").localeCompare(String(a.granted_at || "")))[0];
      return {
        ...def,
        unlocked: mine.length > 0,
        count: mine.length,
        latestEdition: latest ? editionName(latest.edition_id) : null,
        latestNote: latest?.note || "",
      };
    });

    const specialAwards = activeAwards
      .map((g) => {
        const def = SPECIAL_AWARDS.find((a) => a.key === g.award_key);
        return {
          key: g.award_key,
          name: def?.name || g.award_key,
          icon: def?.icon || "trophy",
          tone: def?.tone || "gold",
          description: def?.description || "",
          editionName: editionName(g.edition_id),
          editionId: g.edition_id,
          note: g.note || "",
          grantedAt: g.granted_at || null,
        };
      })
      .sort((a, b) => String(b.grantedAt || "").localeCompare(String(a.grantedAt || "")));

    return {
      participant: {
        id: participant.id,
        display_name: participant.display_name,
        avatar_url: participant.avatar_url || "",
        blocked: !!participant.blocked,
        since: participant.created_date || null,
        submitted: targetSubmitted,
        submittedAt: currentSubmissionsByUser.get(targetUserId)?.submitted_at || null,
      },
      isMe,
      isAdmin,
      email: isMe ? context.user.email : "",
      stats,
      history: fullHistory,
      current,
      viewerSubmitted,
      medals,
      specialAwards,
      currentAwardsRevealed,
    };
  });

export const getMembers = createServerFn({ method: "POST" })
  .middleware([requireUser])
  .validator(z.object({}).optional())
  .handler(async ({ context }) => {
    const db = getDb();
    const [participantsRaw, editions, current] = await Promise.all([
      db.entities.Participant.list().then(asArray),
      db.entities.Edition.filter({}, { sort: "-year", limit: 20 }).then(asArray),
      currentEdition(db),
    ]);

    const participants = [...participantsRaw];

    const isAdmin = context.user.role === "admin";

    const currentPredictions = current
      ? asArray(await db.entities.Prediction.filter({ edition_id: current.id }, { limit: 5000 }))
      : [];
    const currentCategories = current
      ? asArray(await db.entities.Category.filter({ edition_id: current.id }, { sort: "order_index", limit: 200 }))
      : [];
    const currentPhase = current ? resolvePhase(current, currentCategories) : "voting";
    const deadlinePassed = current ? isRevealed(current) : false;

    const agg = new Map();
    for (const edition of editions) {
      const isCurrent = current?.id === edition.id;
      const predictions = isCurrent
        ? currentPredictions
        : asArray(await db.entities.Prediction.filter({ edition_id: edition.id }, { limit: 5000 }));
      if (!predictions.length) continue;
      const categories = isCurrent
        ? currentCategories
        : asArray(await db.entities.Category.filter({ edition_id: edition.id }, { sort: "order_index", limit: 200 }));
      const rows = computeLeaderboard({ participants, categories, predictions });
      const phase = resolvePhase(edition, categories);

      for (const row of rows) {
        const picks = Object.keys(row.picks).length;
        if (!picks) continue;
        const entry = agg.get(row.user_id) || { editions: 0, points: 0, hits: 0, titles: 0, best: null, current: null };
        entry.editions += 1;
        entry.points += row.points;
        entry.hits += row.hits;
        if (row.position === 1 && row.hits + row.misses > 0) entry.titles += 1;
        if (row.hits + row.misses > 0) entry.best = entry.best === null ? row.position : Math.min(entry.best, row.position);
        if (isCurrent) entry.current = { points: row.points, position: row.position, selected: picks, phase };
        agg.set(row.user_id, entry);
      }
    }

    // Merge archived (pre-site) standings linked to real users.
    const [archiveSessions, archiveStandings] = await Promise.all([
      db.entities.ArchiveSession.list().then(asArray).catch(() => []),
      db.entities.ArchiveStanding.list().then(asArray).catch(() => []),
    ]);
    const standingsBySession = new Map();
    for (const row of archiveStandings) {
      if (!standingsBySession.has(row.session_id)) standingsBySession.set(row.session_id, []);
      standingsBySession.get(row.session_id).push(row);
    }
    for (const session of archiveSessions) {
      const rows = (standingsBySession.get(session.id) || []).sort(
        (a, b) => (b.points || 0) - (a.points || 0) || (a.order_index || 0) - (b.order_index || 0) || String(a.name || "").localeCompare(String(b.name || ""), "pt-BR"),
      );
      rows.forEach((row, index) => {
        if (!row.user_id) return;
        const position = index + 1;
        const isChampion = position === 1 && rows.length > 0;
        const entry = agg.get(row.user_id) || { editions: 0, points: 0, hits: 0, titles: 0, best: null, current: null };
        entry.editions += 1;
        entry.points += Number(row.points) || 0;
        if (isChampion) entry.titles = (entry.titles || 0) + 1;
        entry.best = entry.best === null ? position : Math.min(entry.best, position);
        agg.set(row.user_id, entry);
      });
    }

    const currentSubmissions = current ? await listSubmissions(db, current.id) : [];
    const currentSubmissionsByUser = submissionByUser(currentSubmissions);
    const viewerSubmitted = !!currentSubmissionsByUser.get(context.user.id);

    const members = participants
      .map((p) => {
        const entry = agg.get(p.user_id) || {};
        const sub = currentSubmissionsByUser.get(p.user_id);
        const submitted = !!sub;
        const isMe = p.user_id === context.user.id;
        return {
          userId: p.user_id,
          name: p.display_name || "Participante",
          avatar_url: p.avatar_url || "",
          isMe,
          submitted,
          submittedAt: sub?.submitted_at || null,
          picksCount: currentPredictions.filter((pred) => pred.user_id === p.user_id).length,
          canViewPicks: isMe || isAdmin || deadlinePassed || (viewerSubmitted && submitted),
          editions: entry.editions || 0,
          totalPoints: entry.points || 0,
          hits: entry.hits || 0,
          titles: entry.titles || 0,
          best: entry.best ?? null,
          current: entry.current || null,
        };
      })
      .sort(
        (a, b) =>
          Number(b.isMe) - Number(a.isMe) ||
          Number(b.submitted) - Number(a.submitted) ||
          (b.current?.points || 0) - (a.current?.points || 0) ||
          b.totalPoints - a.totalPoints ||
          a.name.localeCompare(b.name, "pt-BR"),
      );

    return {
      members,
      meUserId: context.user.id,
      viewerSubmitted,
      canSeeOthers: viewerSubmitted || deadlinePassed || isAdmin,
      editionName: current?.name || "",
      editionYear: current?.year || null,
      phase: currentPhase,
      deadlinePassed,
      totalCategories: currentCategories.length,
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