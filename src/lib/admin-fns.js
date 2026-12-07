import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireUser } from "@/lib/auth-middleware";
import { getDb } from "@/lib/db.server";
import { computeLeaderboard, resolvePhase } from "@/lib/scoring";
import { currentEdition, loadState } from "@/lib/server-fns";
import { computeAndSyncEditionAwards } from "@/lib/awards-server";

const asArray = (value) => (Array.isArray(value) ? value : value?.items || []);

async function listSubmissionsSafe(db, editionId) {
  try {
    if (!db?.entities?.BallotSubmission) return [];
    return asArray(await db.entities.BallotSubmission.filter({ edition_id: editionId }, { limit: 2000 }));
  } catch {
    return [];
  }
}

export function assertAdmin(user) {
  if (user?.role !== "admin") {
    throw Object.assign(new Error("Apenas o administrador principal pode fazer isso."), { status: 403 });
  }
}

const statusSchema = z.enum(["draft", "open", "locked", "live", "finished", "upcoming"]);

const editionInput = z.object({
  id: z.string().optional(),
  name: z.string().min(2),
  year: z.number().int().min(2020).max(2100),
  tagline: z.string().max(160).optional(),
  event_datetime: z.string().optional().default(""),
  predictions_deadline: z.string().optional().default(""),
  status: statusSchema,
  is_current: z.boolean(),
  copyFromId: z.string().optional(),
});

function toIsoOrEmpty(value) {
  if (!value) return "";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) {
    throw Object.assign(new Error("Data inválida."), { status: 400 });
  }
  return date.toISOString();
}

export const adminGetOverview = createServerFn({ method: "POST" })
  .middleware([requireUser])
  .validator(z.object({ editionId: z.string().optional() }).optional())
  .handler(async ({ data, context }) => {
    assertAdmin(context.user);
    const db = getDb();
    const { edition, categories, nominees, predictions, participants } = await loadState(context, data?.editionId);
    const editions = asArray(await db.entities.Edition.filter({}, { sort: "-year", limit: 30 }));
    const rows = computeLeaderboard({ participants, categories, predictions });
    const submissions = edition ? await listSubmissionsSafe(db, edition.id) : [];

    return {
      editions: editions.map((e) => ({
        id: e.id,
        name: e.name,
        year: e.year,
        status: e.status || "upcoming",
        is_current: !!e.is_current,
        event_datetime: e.event_datetime,
        predictions_deadline: e.predictions_deadline,
        tagline: e.tagline || "",
      })),
      edition: edition
        ? {
            id: edition.id,
            name: edition.name,
            year: edition.year,
            tagline: edition.tagline || "",
            event_datetime: edition.event_datetime,
            predictions_deadline: edition.predictions_deadline,
            status: edition.status || "upcoming",
            is_current: !!edition.is_current,
          }
        : null,
      phase: resolvePhase(edition, categories),
      categories: categories.map((c) => ({
        id: c.id,
        name: c.name,
        description: c.description || "",
        points: c.points || 1,
        order_index: c.order_index || 0,
        is_goty: !!c.is_goty,
        is_narrative: !!c.is_narrative,
        is_direction: !!c.is_direction,
        is_acting: !!c.is_acting,
        winner_nominee_id: c.winner_nominee_id || null,
        winner_nominee_name: c.winner_nominee_name || "",
        announced_at: c.announced_at || null,
        nominees: nominees
          .filter((n) => n.category_id === c.id)
          .map((n) => ({ id: n.id, name: n.name, subtitle: n.subtitle || "", image_url: n.image_url || "" })),
      })),
      stats: {
        participants: participants.length,
        submitted: submissions.length,
        announced: categories.filter((c) => c.winner_nominee_id).length,
        total: categories.length,
        predictions: predictions.length,
      },
      leaders: rows.slice(0, 5),
    };
  });

export const adminSaveEdition = createServerFn({ method: "POST" })
  .middleware([requireUser])
  .validator(editionInput)
  .handler(async ({ data, context }) => {
    assertAdmin(context.user);
    const db = getDb();
    const payload = {
      name: data.name,
      year: data.year,
      tagline: data.tagline || "",
      event_datetime: toIsoOrEmpty(data.event_datetime),
      predictions_deadline: toIsoOrEmpty(data.predictions_deadline),
      status: data.status === "upcoming" ? "open" : data.status,
      is_current: data.is_current,
    };

    const saved = data.id
      ? await db.entities.Edition.update(data.id, payload)
      : await db.entities.Edition.create(payload);

    if (!data.id && data.copyFromId) {
      const sourceCategories = asArray(
        await db.entities.Category.filter({ edition_id: data.copyFromId }, { sort: "order_index", limit: 300 }),
      );
      const sourceNominees = asArray(
        await db.entities.Nominee.filter({ edition_id: data.copyFromId }, { sort: "order_index", limit: 2000 }),
      );

      const categoryMap = new Map();
      for (const category of sourceCategories) {
        const copy = await db.entities.Category.create({
          edition_id: saved.id,
          name: category.name,
          description: category.description || "",
          points: category.points || 1,
          order_index: category.order_index || 0,
          is_goty: !!category.is_goty,
        });
        categoryMap.set(category.id, copy.id);
      }

      const nominees = sourceNominees
        .filter((nominee) => categoryMap.has(nominee.category_id))
        .map((nominee) => ({
          edition_id: saved.id,
          category_id: categoryMap.get(nominee.category_id),
          name: nominee.name,
          subtitle: nominee.subtitle || "",
          image_url: nominee.image_url || "",
          order_index: nominee.order_index || 0,
        }));
      if (nominees.length) await db.entities.Nominee.bulkCreate(nominees);
    }

    if (data.is_current) {
      const others = asArray(await db.entities.Edition.filter({ is_current: true }, { limit: 50 }));
      const stale = others.filter((e) => e.id !== saved.id);
      if (stale.length) await db.entities.Edition.bulkUpdate(stale.map((e) => ({ id: e.id, is_current: false })));
    }

    await db.entities.AuditLog.create({
      edition_id: saved.id,
      category_name: data.name,
      action: "edição",
      previous_result: "",
      new_result: data.is_current ? "edição atual" : "configuração",
      actor_email: context.user.email,
      actor_name: context.user.full_name || "",
      at: new Date().toISOString(),
    });

    return { ok: true, id: saved.id };
  });

export const adminDeleteEdition = createServerFn({ method: "POST" })
  .middleware([requireUser])
  .validator(z.object({ editionId: z.string().min(1) }))
  .handler(async ({ data, context }) => {
    assertAdmin(context.user);
    const db = getDb();
    const edition = await db.entities.Edition.get(data.editionId);
    if (!edition) throw Object.assign(new Error("Edição não encontrada."), { status: 404 });

    const wasCurrent = !!edition.is_current;
    const name = edition.name || "Edição";

    await db.entities.AuditLog.deleteMany({ edition_id: data.editionId });
    await db.entities.Edition.delete(data.editionId);

    let nextEditionId = null;
    if (wasCurrent) {
      const remaining = asArray(await db.entities.Edition.filter({}, { sort: "-year", limit: 30 }));
      if (remaining.length > 0) {
        const next = remaining[0];
        if (!next.is_current) await db.entities.Edition.update(next.id, { is_current: true });
        nextEditionId = next.id;
      }
    }

    await db.entities.AuditLog.create({
      edition_id: null,
      category_name: name,
      action: "edição",
      previous_result: edition.status || "",
      new_result: "excluída",
      actor_email: context.user.email,
      actor_name: context.user.full_name || "",
      at: new Date().toISOString(),
    });

    return { ok: true, nextEditionId };
  });

export const adminSetEditionStatus = createServerFn({ method: "POST" })
  .middleware([requireUser])
  .validator(z.object({ editionId: z.string(), status: statusSchema }))
  .handler(async ({ data, context }) => {
    assertAdmin(context.user);
    const db = getDb();
    const status = data.status === "upcoming" ? "open" : data.status;
    const edition = await db.entities.Edition.get(data.editionId);
    if (!edition) throw Object.assign(new Error("Edição não encontrada."), { status: 404 });

    const previous = edition.status || "draft";
    await db.entities.Edition.update(data.editionId, { status });
    await db.entities.AuditLog.create({
      edition_id: data.editionId,
      category_name: edition.name || "",
      action: "situação",
      previous_result: previous,
      new_result: status,
      actor_email: context.user.email,
      actor_name: context.user.full_name || "",
      at: new Date().toISOString(),
    });

    await computeAndSyncEditionAwards(db, data.editionId, {
      actorUserId: context.user.id,
      actorName: context.user.full_name || context.user.email || "Admin",
      reason: `status:${status}`,
    }).catch(() => {});

    return { ok: true, status };
  });

export const adminSaveCategory = createServerFn({ method: "POST" })
  .middleware([requireUser])
  .validator(
    z.object({
      id: z.string().optional(),
      editionId: z.string(),
      name: z.string().min(2),
      description: z.string().max(400).optional(),
      points: z.number().min(0).max(50),
      isGoty: z.boolean().optional(),
      isNarrative: z.boolean().optional(),
      isDirection: z.boolean().optional(),
      isActing: z.boolean().optional(),
    }),
  )
  .handler(async ({ data, context }) => {
    assertAdmin(context.user);
    const db = getDb();
    const payload = {
      name: data.name,
      description: data.description || "",
      points: data.points,
      is_goty: !!data.isGoty,
      is_narrative: !!data.isNarrative,
      is_direction: !!data.isDirection,
      is_acting: !!data.isActing,
    };

    if (data.id) {
      await db.entities.Category.update(data.id, payload);
      await computeAndSyncEditionAwards(db, data.editionId, {
        actorUserId: context.user.id,
        actorName: context.user.full_name || context.user.email || "Admin",
        reason: "category-updated",
      }).catch(() => {});
      return { ok: true, id: data.id };
    }

    const existing = asArray(await db.entities.Category.filter({ edition_id: data.editionId }, { limit: 300 }));
    const created = await db.entities.Category.create({
      edition_id: data.editionId,
      ...payload,
      order_index: existing.length,
    });
    return { ok: true, id: created.id };
  });

export const adminDeleteCategory = createServerFn({ method: "POST" })
  .middleware([requireUser])
  .validator(z.object({ id: z.string() }))
  .handler(async ({ data, context }) => {
    assertAdmin(context.user);
    const db = getDb();
    const category = await db.entities.Category.get(data.id).catch(() => null);
    const nominees = asArray(await db.entities.Nominee.filter({ category_id: data.id }, { limit: 200 }));
    if (nominees.length) await db.entities.Nominee.deleteMany({ category_id: data.id });
    await db.entities.Prediction.deleteMany({ category_id: data.id });
    await db.entities.Category.delete(data.id);
    if (category?.edition_id) {
      await computeAndSyncEditionAwards(db, category.edition_id, {
        actorUserId: context.user.id,
        actorName: context.user.full_name || context.user.email || "Admin",
        reason: "category-deleted",
      }).catch(() => {});
    }
    return { ok: true };
  });

export const adminMoveCategory = createServerFn({ method: "POST" })
  .middleware([requireUser])
  .validator(z.object({ id: z.string(), direction: z.enum(["up", "down"]) }))
  .handler(async ({ data, context }) => {
    assertAdmin(context.user);
    const db = getDb();
    const category = await db.entities.Category.get(data.id);
    const siblings = asArray(
      await db.entities.Category.filter({ edition_id: category.edition_id }, { sort: "order_index", limit: 300 }),
    );
    const index = siblings.findIndex((c) => c.id === category.id);
    const swapWith = data.direction === "up" ? index - 1 : index + 1;
    if (swapWith < 0 || swapWith >= siblings.length) return { ok: true };

    await db.entities.Category.bulkUpdate([
      { id: siblings[index].id, order_index: swapWith },
      { id: siblings[swapWith].id, order_index: index },
    ]);
    return { ok: true };
  });

export const adminReorderCategories = createServerFn({ method: "POST" })
  .middleware([requireUser])
  .validator(z.object({ orderedIds: z.array(z.string()).min(1).max(300) }))
  .handler(async ({ data, context }) => {
    assertAdmin(context.user);
    const db = getDb();
    await db.entities.Category.bulkUpdate(data.orderedIds.map((id, index) => ({ id, order_index: index })));
    return { ok: true };
  });

export const adminSaveNominee = createServerFn({ method: "POST" })
  .middleware([requireUser])
  .validator(
    z.object({
      id: z.string().optional(),
      categoryId: z.string(),
      name: z.string().min(1),
      subtitle: z.string().max(120).optional(),
      imageUrl: z.string().max(600).optional(),
    }),
  )
  .handler(async ({ data, context }) => {
    assertAdmin(context.user);
    const db = getDb();
    const category = await db.entities.Category.get(data.categoryId);

    if (data.id) {
      await db.entities.Nominee.update(data.id, {
        name: data.name,
        subtitle: data.subtitle || "",
        image_url: data.imageUrl || "",
      });
      return { ok: true, id: data.id };
    }

    const existing = asArray(await db.entities.Nominee.filter({ category_id: data.categoryId }, { limit: 100 }));
    const created = await db.entities.Nominee.create({
      edition_id: category.edition_id,
      category_id: data.categoryId,
      name: data.name,
      subtitle: data.subtitle || "",
      image_url: data.imageUrl || "",
      order_index: existing.length,
    });
    return { ok: true, id: created.id };
  });

export const adminDeleteNominee = createServerFn({ method: "POST" })
  .middleware([requireUser])
  .validator(z.object({ id: z.string() }))
  .handler(async ({ data, context }) => {
    assertAdmin(context.user);
    const db = getDb();
    const nominee = await db.entities.Nominee.get(data.id);
    const categories = asArray(await db.entities.Category.filter({ winner_nominee_id: data.id }, { limit: 5 }));
    for (const category of categories) {
      await db.entities.Category.update(category.id, {
        winner_nominee_id: null,
        winner_nominee_name: null,
        announced_at: null,
      });
    }
    await db.entities.Prediction.deleteMany({ nominee_id: nominee.id });
    await db.entities.Nominee.delete(data.id);
    if (nominee?.edition_id) {
      await computeAndSyncEditionAwards(db, nominee.edition_id, {
        actorUserId: context.user.id,
        actorName: context.user.full_name || context.user.email || "Admin",
        reason: "nominee-deleted",
      }).catch(() => {});
    }
    return { ok: true };
  });

export const adminSetWinner = createServerFn({ method: "POST" })
  .middleware([requireUser])
  .validator(z.object({ categoryId: z.string(), nomineeId: z.string().nullable() }))
  .handler(async ({ data, context }) => {
    assertAdmin(context.user);
    const db = getDb();
    const category = await db.entities.Category.get(data.categoryId);
    if (!category) throw Object.assign(new Error("Categoria não encontrada."), { status: 404 });

    let nomineeName = "";
    if (data.nomineeId) {
      const nominee = await db.entities.Nominee.get(data.nomineeId);
      if (!nominee || nominee.category_id !== category.id) {
        throw Object.assign(new Error("Indicado inválido para esta categoria."), { status: 400 });
      }
      nomineeName = nominee.name;
    }

    const previous = category.winner_nominee_name || "";
    await db.entities.Category.update(category.id, {
      winner_nominee_id: data.nomineeId,
      winner_nominee_name: nomineeName,
      announced_at: data.nomineeId ? new Date().toISOString() : null,
    });

    await db.entities.AuditLog.create({
      edition_id: category.edition_id,
      category_id: category.id,
      category_name: category.name,
      action: !data.nomineeId ? "remoção" : previous ? "correção" : "resultado",
      previous_result: previous,
      new_result: nomineeName,
      actor_email: context.user.email,
      actor_name: context.user.full_name || "",
      at: new Date().toISOString(),
    });

    await computeAndSyncEditionAwards(db, category.edition_id, {
      actorUserId: context.user.id,
      actorName: context.user.full_name || context.user.email || "Admin",
      reason: "winner-changed",
    }).catch(() => {});

    return { ok: true };
  });

export const adminGetParticipants = createServerFn({ method: "POST" })
  .middleware([requireUser])
  .validator(z.object({}).optional())
  .handler(async ({ context }) => {
    assertAdmin(context.user);
    const db = getDb();
    const edition = await currentEdition(db);
    const participants = asArray(await db.entities.Participant.list());
    const users = asArray(await db.entities.User.list());
    const categories = edition
      ? asArray(await db.entities.Category.filter({ edition_id: edition.id }, { limit: 200 }))
      : [];
    const predictions = edition
      ? asArray(await db.entities.Prediction.filter({ edition_id: edition.id }, { limit: 5000 }))
      : [];
    const submissions = edition ? await listSubmissionsSafe(db, edition.id) : [];
    const submittedByUser = new Set(submissions.map((s) => s.user_id));

    const rows = computeLeaderboard({ participants, categories, predictions });
    const emailById = new Map(users.map((u) => [u.id, u.email]));

    return {
      rows: rows.map((row) => ({
        ...row,
        picks: undefined,
        email: emailById.get(row.user_id) || "",
        picksCount: Object.keys(row.picks || {}).length,
        submitted: submittedByUser.has(row.user_id),
      })),
      editionName: edition?.name || "",
    };
  });

export const adminGetPredictions = createServerFn({ method: "POST" })
  .middleware([requireUser])
  .validator(z.object({}).optional())
  .handler(async ({ context }) => {
    assertAdmin(context.user);
    const { categories, predictions, participants } = await loadState(context);
    const nameByUser = new Map(participants.map((p) => [p.user_id, p.display_name || "Participante"]));

    return {
      rows: participants
        .map((participant) => ({
          participantId: participant.id,
          name: participant.display_name || "Participante",
          blocked: !!participant.blocked,
          picks: categories.map((category) => {
            const pick = predictions.find(
              (p) => p.user_id === participant.user_id && p.category_id === category.id,
            );
            return {
              categoryId: category.id,
              categoryName: category.name,
              nomineeName: pick?.nominee_name || "",
              winnerName: category.winner_nominee_name || "",
              correct: category.winner_nominee_id ? pick?.nominee_id === category.winner_nominee_id : null,
            };
          }),
        }))
        .filter((row) => row.picks.some((p) => p.nomineeName)),
      categories: categories.map((c) => ({ id: c.id, name: c.name })),
    };
  });

export const adminSetParticipant = createServerFn({ method: "POST" })
  .middleware([requireUser])
  .validator(
    z.object({
      participantId: z.string(),
      blocked: z.boolean().optional(),
      reopen: z.boolean().optional(),
    }),
  )
  .handler(async ({ data, context }) => {
    assertAdmin(context.user);
    const db = getDb();
    const patch = {};
    if (typeof data.blocked === "boolean") patch.blocked = data.blocked;
    if (Object.keys(patch).length) await db.entities.Participant.update(data.participantId, patch);
    if (data.reopen) {
      const edition = await currentEdition(db);
      const participant = await db.entities.Participant.get(data.participantId);
      if (edition && participant && db?.entities?.BallotSubmission) {
        await db.entities.BallotSubmission.deleteMany({ edition_id: edition.id, user_id: participant.user_id });
      } else if (edition && participant) {
        await db.entities.Participant.update(participant.id, { ballot_submitted_at: null });
      }
    }
    return { ok: true };
  });

export const adminRemoveParticipant = createServerFn({ method: "POST" })
  .middleware([requireUser])
  .validator(z.object({ participantId: z.string(), userId: z.string() }))
  .handler(async ({ data, context }) => {
    assertAdmin(context.user);
    const db = getDb();
    await db.entities.Prediction.deleteMany({ user_id: data.userId });
    if (db?.entities?.BallotSubmission) {
      await db.entities.BallotSubmission.deleteMany({ user_id: data.userId }).catch(() => {});
    }
    await db.entities.Participant.delete(data.participantId);
    const current = await currentEdition(db);
    if (current?.id) {
      await computeAndSyncEditionAwards(db, current.id, {
        actorUserId: context.user.id,
        actorName: context.user.full_name || context.user.email || "Admin",
        reason: "participant-removed",
      }).catch(() => {});
    }
    return { ok: true };
  });

export const adminGetUsers = createServerFn({ method: "POST" })
  .middleware([requireUser])
  .validator(z.object({}).optional())
  .handler(async ({ context }) => {
    assertAdmin(context.user);
    const db = getDb();
    const [users, participants] = await Promise.all([
      db.entities.User.list().then(asArray),
      db.entities.Participant.list().then(asArray),
    ]);
    const participantByUserId = new Map(participants.map((p) => [p.user_id, p]));

    const rows = users
      .map((user) => {
        const participant = participantByUserId.get(user.id);
        return {
          id: user.id,
          name: user.full_name || (user.email || "").split("@")[0] || "Usuário",
          email: user.email || "",
          role: user.role || "user",
          createdAt: user.created_date || null,
          isMe: user.id === context.user.id,
          participantId: participant?.id || null,
          blocked: !!participant?.blocked,
          hasParticipant: !!participant,
        };
      })
      .sort(
        (a, b) =>
          Number(b.isMe) - Number(a.isMe) ||
          Number(a.role !== "admin") - Number(b.role !== "admin") ||
          a.name.localeCompare(b.name, "pt-BR"),
      );

    return { rows };
  });

export const adminDeleteUser = createServerFn({ method: "POST" })
  .middleware([requireUser])
  .validator(z.object({ userId: z.string() }))
  .handler(async ({ data, context }) => {
    assertAdmin(context.user);
    if (data.userId === context.user.id) {
      throw Object.assign(new Error("Você não pode excluir a própria conta por aqui."), { status: 400 });
    }
    const db = getDb();
    const users = asArray(await db.entities.User.list());
    const target = users.find((u) => u.id === data.userId);
    if (!target) throw Object.assign(new Error("Usuário não encontrado."), { status: 404 });
    if (target.role === "admin") {
      throw Object.assign(new Error("Não é possível excluir uma conta de administrador."), { status: 400 });
    }

    // Best-effort cleanup for records without FK cascade.
    await db.entities.Prediction.deleteMany({ user_id: data.userId }).catch(() => {});
    if (db?.entities?.BallotSubmission) {
      await db.entities.BallotSubmission.deleteMany({ user_id: data.userId }).catch(() => {});
    }
    // Keep archive history, but detach the deleted account.
    if (db?.entities?.ArchiveStanding) {
      const linked = await db.entities.ArchiveStanding.filter({ user_id: data.userId }, { limit: 2000 }).then(asArray).catch(() => []);
      if (linked.length) {
        await db.entities.ArchiveStanding.bulkUpdate(linked.map((row) => ({ id: row.id, user_id: null }))).catch(() => {});
      }
    }
    await db.entities.Participant.deleteMany({ user_id: data.userId }).catch(() => {});
    if (db?.entities?.Session) {
      await db.entities.Session.deleteMany({ user_id: data.userId }).catch(() => {});
    }

    await db.entities.User.delete(data.userId);
    return { ok: true };
  });

export const adminGetAudit = createServerFn({ method: "POST" })
  .middleware([requireUser])
  .validator(z.object({}).optional())
  .handler(async ({ context }) => {
    assertAdmin(context.user);
    const db = getDb();
    const logs = asArray(await db.entities.AuditLog.filter({}, { sort: "-at", limit: 120 }));
    return {
      logs: logs.map((log) => ({
        id: log.id,
        categoryName: log.category_name || "",
        action: log.action,
        previous: log.previous_result || "",
        next: log.new_result || "",
        actor: log.actor_name || log.actor_email || "administrador",
        at: log.at,
      })),
    };
  });