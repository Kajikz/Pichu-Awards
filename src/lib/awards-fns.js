import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireUser } from "@/lib/auth-middleware";
import { getDb } from "@/lib/db.server";
import { assertAdmin } from "@/lib/admin-fns";
import { currentEdition } from "@/lib/server-fns";
import { computeAndSyncEditionAwards, getEditionAwardsState } from "@/lib/awards-server";
import { SPECIAL_AWARDS, MEDAL_DEFINITIONS, areEditionAwardsRevealed, lockAwardsState } from "@/lib/awards";

const asArray = (value) => (Array.isArray(value) ? value : value?.items || []);

async function getEditionOrCurrent(db, editionId) {
  if (editionId) return db.entities.Edition.get(editionId).catch(() => null);
  return currentEdition(db);
}

export const getHallOfFame = createServerFn({ method: "POST" })
  .middleware([requireUser])
  .validator(z.object({ editionId: z.string().optional() }).optional())
  .handler(async ({ data }) => {
    const db = getDb();
    const edition = await getEditionOrCurrent(db, data?.editionId);
    if (!edition) {
      return { edition: null, editions: [], awards: [], medals: [], participantMedals: [], stats: null, meta: null, awardsRevealed: false };
    }

    // Ensure awards are in sync for finished/live/current viewing (idempotent).
    // The persisted grants stay ready for the admin, but public reads are locked
    // until the edition status is manually set to "finished".
    await computeAndSyncEditionAwards(db, edition.id, { reason: "auto-view" }).catch(() => null);
    const awardsRevealed = areEditionAwardsRevealed(edition);
    const state = await getEditionAwardsState(db, edition.id);
    const publicState = awardsRevealed ? state : lockAwardsState(state);
    const [participants, editions, allMedalGrants, allAwardGrants] = await Promise.all([
      db.entities.Participant.list().then(asArray),
      db.entities.Edition.filter({}, { sort: "-year", limit: 200 }).then(asArray),
      db.entities.MedalGrant.filter({}, { limit: 5000 }).then(asArray).catch(() => []),
      db.entities.AwardGrant.filter({}, { limit: 5000 }).then(asArray).catch(() => []),
    ]);

    const finishedEditionIds = new Set(editions.filter((e) => areEditionAwardsRevealed(e)).map((e) => e.id));
    const activeMedals = allMedalGrants.filter((g) => !g.revoked && finishedEditionIds.has(g.edition_id));
    const activeAwards = allAwardGrants.filter((g) => !g.revoked && finishedEditionIds.has(g.edition_id));

    const participantMedals = participants
      .map((p) => {
        const mine = activeMedals.filter((g) => g.user_id === p.user_id);
        const myAwards = activeAwards.filter((g) => g.user_id === p.user_id);
        const byMedal = MEDAL_DEFINITIONS.map((def) => {
          const grants = mine.filter((g) => g.medal_key === def.key);
          const latest = grants.sort((a, b) => String(b.granted_at || "").localeCompare(String(a.granted_at || "")))[0];
          const editionName = latest ? editions.find((e) => e.id === latest.edition_id)?.name : null;
          return {
            ...def,
            unlocked: grants.length > 0,
            count: grants.length,
            latestEdition: editionName || null,
            latestNote: latest?.note || "",
          };
        });
        return {
          user_id: p.user_id,
          name: p.display_name || "Participante",
          avatar_url: p.avatar_url || "",
          medals: byMedal,
          unlockedCount: byMedal.filter((m) => m.unlocked).length,
          totalAwards: myAwards.length,
        };
      })
      .sort((a, b) => b.unlockedCount - a.unlockedCount || b.totalAwards - a.totalAwards || a.name.localeCompare(b.name, "pt-BR"));

    // global stats
    const streakStats = state?.stats || null;

    return {
      edition: publicState?.edition || { id: edition.id, name: edition.name, year: edition.year, status: edition.status },
      editions: editions.map((e) => ({ id: e.id, name: e.name, year: e.year, status: e.status, is_current: !!e.is_current })),
      awards: publicState?.awards || [],
      medals: publicState?.medals || [],
      participantMedals,
      stats: awardsRevealed ? streakStats : null,
      meta: awardsRevealed ? state?.meta || null : null,
      awardsRevealed,
    };
  });

export const getEditionAwards = createServerFn({ method: "POST" })
  .middleware([requireUser])
  .validator(z.object({ editionId: z.string().optional() }).optional())
  .handler(async ({ data }) => {
    const db = getDb();
    const edition = await getEditionOrCurrent(db, data?.editionId);
    if (!edition) return { edition: null, awards: [], medals: [], awardsRevealed: false };
    await computeAndSyncEditionAwards(db, edition.id, { reason: "auto-view" }).catch(() => null);
    const awardsRevealed = areEditionAwardsRevealed(edition);
    const state = await getEditionAwardsState(db, edition.id);
    const publicState = awardsRevealed ? state : lockAwardsState(state);
    return {
      edition: publicState?.edition || null,
      awards: publicState?.awards || [],
      medals: publicState?.medals || [],
      stats: awardsRevealed ? state?.stats || null : null,
      meta: awardsRevealed ? state?.meta || null : null,
      awardsRevealed,
    };
  });

export const adminGetAwardsDashboard = createServerFn({ method: "POST" })
  .middleware([requireUser])
  .validator(z.object({ editionId: z.string().optional() }).optional())
  .handler(async ({ data, context }) => {
    assertAdmin(context.user);
    const db = getDb();
    const edition = await getEditionOrCurrent(db, data?.editionId);
    const editions = await db.entities.Edition.filter({}, { sort: "-year", limit: 30 }).then(asArray);
    if (!edition) return { edition: null, editions, awards: [], medals: [], logs: [], settings: {} };

    await computeAndSyncEditionAwards(db, edition.id, { reason: "auto-admin-view" }).catch(() => null);
    const state = await getEditionAwardsState(db, edition.id);
    const awardsRevealed = areEditionAwardsRevealed(edition);

    // include eligible preview (from evaluation)
    const evalAwards = state?.evaluation?.awards || [];
    const evalMedals = state?.evaluation?.medals || [];
    const awards = (state?.awards || []).map((a) => {
      const preview = evalAwards.find((e) => e.key === a.key);
      return { ...a, eligible: preview?.winners || [] };
    });
    const medals = (state?.medals || []).map((m) => {
      const preview = evalMedals.find((e) => e.key === m.key);
      return { ...m, eligible: preview?.winners || [] };
    });

    return {
      edition: state?.edition,
      editions: editions.map((e) => ({ id: e.id, name: e.name, year: e.year, status: e.status, is_current: !!e.is_current })),
      awards,
      medals,
      stats: state?.stats || null,
      meta: state?.meta || null,
      logs: state?.logs || [],
      settings: state?.settings || {},
      definitions: { awards: SPECIAL_AWARDS, medals: MEDAL_DEFINITIONS },
      awardsRevealed,
    };
  });

export const adminToggleAward = createServerFn({ method: "POST" })
  .middleware([requireUser])
  .validator(z.object({ editionId: z.string(), awardKey: z.string(), enabled: z.boolean() }))
  .handler(async ({ data, context }) => {
    assertAdmin(context.user);
    const db = getDb();
    const def = SPECIAL_AWARDS.find((a) => a.key === data.awardKey);
    if (!def) throw Object.assign(new Error("Premiação inválida."), { status: 400 });

    const existing = asArray(await db.entities.AwardSetting.filter({ edition_id: data.editionId, award_key: data.awardKey }, { limit: 1 }))[0];
    if (existing) {
      await db.entities.AwardSetting.update(existing.id, { enabled: data.enabled });
    } else {
      await db.entities.AwardSetting.create({ edition_id: data.editionId, award_key: data.awardKey, enabled: data.enabled });
    }

    await db.entities.AuditLog.create({
      edition_id: data.editionId,
      category_name: def.name,
      action: "premiação",
      previous_result: data.enabled ? "desativada" : "ativada",
      new_result: data.enabled ? "ativada" : "desativada",
      actor_email: context.user.email,
      actor_name: context.user.full_name || "",
      at: new Date().toISOString(),
    });

    await computeAndSyncEditionAwards(db, data.editionId, {
      actorUserId: context.user.id,
      actorName: context.user.full_name || context.user.email || "Admin",
      reason: data.enabled ? "award-enabled" : "award-disabled",
    });

    return { ok: true };
  });

export const adminRecalcAwards = createServerFn({ method: "POST" })
  .middleware([requireUser])
  .validator(z.object({ editionId: z.string() }))
  .handler(async ({ data, context }) => {
    assertAdmin(context.user);
    const db = getDb();
    const result = await computeAndSyncEditionAwards(db, data.editionId, {
      actorUserId: context.user.id,
      actorName: context.user.full_name || context.user.email || "Admin",
      reason: "manual-recalc",
    });

    await db.entities.AuditLog.create({
      edition_id: data.editionId,
      category_name: "Premiações e medalhas",
      action: "recálculo",
      previous_result: "",
      new_result: result.summary || "Recálculo executado",
      actor_email: context.user.email,
      actor_name: context.user.full_name || "",
      at: new Date().toISOString(),
    });

    return { ok: true, ...result };
  });

export const getProfileMedals = createServerFn({ method: "POST" })
  .middleware([requireUser])
  .validator(z.object({ userId: z.string() }))
  .handler(async ({ data }) => {
    const db = getDb();
    const [grants, awards, editions] = await Promise.all([
      db.entities.MedalGrant.filter({ user_id: data.userId }, { limit: 500 }).then(asArray).catch(() => []),
      db.entities.AwardGrant.filter({ user_id: data.userId }, { limit: 500 }).then(asArray).catch(() => []),
      db.entities.Edition.filter({}, { sort: "-year", limit: 100 }).then(asArray).catch(() => []),
    ]);
    const finishedEditionIds = new Set(editions.filter((e) => areEditionAwardsRevealed(e)).map((e) => e.id));
    const activeMedals = grants.filter((g) => !g.revoked && finishedEditionIds.has(g.edition_id));
    const activeAwards = awards.filter((g) => !g.revoked && finishedEditionIds.has(g.edition_id));
    const editionName = (id) => editions.find((e) => e.id === id)?.name || "Edição";

    const medals = MEDAL_DEFINITIONS.map((def) => {
      const mine = activeMedals.filter((g) => g.medal_key === def.key);
      const latest = mine.sort((a, b) => String(b.granted_at || "").localeCompare(String(a.granted_at || "")))[0];
      return {
        ...def,
        unlocked: mine.length > 0,
        count: mine.length,
        editionName: latest ? editionName(latest.edition_id) : null,
        grantedAt: latest?.granted_at || null,
        note: latest?.note || "",
      };
    });

    const specialAwards = activeAwards.map((g) => {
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
    }).sort((a, b) => String(b.grantedAt || "").localeCompare(String(a.grantedAt || "")));

    return { medals, specialAwards };
  });
