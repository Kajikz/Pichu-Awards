import { evaluateEditionAwards, SPECIAL_AWARDS, MEDAL_DEFINITIONS } from "@/lib/awards";

function metricNumber(value) {
  const n = Number(value);
  return Number.isFinite(n) ? n : 0;
}

const asArray = (value) => (Array.isArray(value) ? value : value?.items || []);

async function loadEditionBundle(db, editionId) {
  const [edition, categories, nominees, predictions, participants] = await Promise.all([
    db.entities.Edition.get(editionId).catch(() => null),
    db.entities.Category.filter({ edition_id: editionId }, { sort: "order_index", limit: 300 }).then(asArray),
    db.entities.Nominee.filter({ edition_id: editionId }, { limit: 4000 }).then(asArray),
    db.entities.Prediction.filter({ edition_id: editionId }, { limit: 10000 }).then(asArray),
    db.entities.Participant.list().then(asArray),
  ]);
  return { edition, categories, nominees, predictions, participants };
}

async function editionsParticipatedByUser(db) {
  // count distinct editions where user has predictions (or submission)
  const predictions = await db.entities.Prediction.list({ limit: 20000 }).then(asArray).catch(() => []);
  let submissions = [];
  if (db?.entities?.BallotSubmission?.list) {
    submissions = await db.entities.BallotSubmission.list({ limit: 20000 }).then(asArray).catch(() => []);
  }
  const map = new Map();
  for (const p of predictions) {
    if (!p?.user_id || !p?.edition_id) continue;
    if (!map.has(p.user_id)) map.set(p.user_id, new Set());
    map.get(p.user_id).add(p.edition_id);
  }
  for (const s of submissions) {
    if (!s?.user_id || !s?.edition_id) continue;
    if (!map.has(s.user_id)) map.set(s.user_id, new Set());
    map.get(s.user_id).add(s.edition_id);
  }
  const out = {};
  for (const [userId, set] of map) out[userId] = set.size;
  return out;
}

async function getSettingsMap(db, editionId) {
  const rows = await db.entities.AwardSetting.filter({ edition_id: editionId }, { limit: 200 }).then(asArray).catch(() => []);
  const map = {};
  // default enabled
  for (const def of SPECIAL_AWARDS) map[def.key] = true;
  for (const row of rows) map[row.award_key] = !!row.enabled;
  return map;
}

function grantKeyAward(g) {
  return `${g.award_key}::${g.user_id}`;
}
function grantKeyMedal(g) {
  return `${g.medal_key}::${g.user_id}`;
}

export async function computeAndSyncEditionAwards(db, editionId, { actorUserId = null, actorName = "", reason = "auto" } = {}) {
  if (!editionId) return { ok: false, reason: "missing-edition" };
  const bundle = await loadEditionBundle(db, editionId);
  if (!bundle.edition) return { ok: false, reason: "edition-not-found" };

  const [settingsMap, participation] = await Promise.all([
    getSettingsMap(db, editionId),
    editionsParticipatedByUser(db),
  ]);

  const evaluation = evaluateEditionAwards({
    edition: bundle.edition,
    categories: bundle.categories,
    predictions: bundle.predictions,
    participants: bundle.participants,
    editionsParticipatedByUser: participation,
    settings: settingsMap,
  });

  const now = new Date().toISOString();
  const existingAwards = await db.entities.AwardGrant.filter({ edition_id: editionId }, { limit: 2000 }).then(asArray).catch(() => []);
  const existingMedals = await db.entities.MedalGrant.filter({ edition_id: editionId }, { limit: 2000 }).then(asArray).catch(() => []);

  const activeAwards = existingAwards.filter((g) => !g.revoked);
  const activeMedals = existingMedals.filter((g) => !g.revoked);
  const activeAwardMap = new Map(activeAwards.map((g) => [grantKeyAward(g), g]));
  const activeMedalMap = new Map(activeMedals.map((g) => [grantKeyMedal(g), g]));

  const desiredAwards = new Map();
  for (const [key, winners] of evaluation.awardWinners.entries()) {
    for (const w of winners) desiredAwards.set(`${key}::${w.user_id}`, { ...w, award_key: key });
  }
  const desiredMedals = new Map();
  for (const [key, winners] of evaluation.medalWinners.entries()) {
    for (const w of winners) desiredMedals.set(`${key}::${w.user_id}`, { ...w, medal_key: key });
  }

  let grantedAwards = 0;
  let revokedAwards = 0;
  let grantedMedals = 0;
  let revokedMedals = 0;

  // Revoke awards no longer deserved / disabled
  for (const [k, row] of activeAwardMap.entries()) {
    if (!desiredAwards.has(k)) {
      await db.entities.AwardGrant.update(row.id, { revoked: true, revoked_at: now, source: reason });
      revokedAwards += 1;
    } else {
      const desired = desiredAwards.get(k);
      // update metric/note if changed (keep grant record)
      if (metricNumber(row.metric_value) !== metricNumber(desired.metric_value) || (row.note || "") !== (desired.note || "")) {
        await db.entities.AwardGrant.update(row.id, { metric_value: desired.metric_value, note: desired.note || "", source: reason });
      }
    }
  }
  // Grant new awards
  for (const [k, desired] of desiredAwards.entries()) {
    if (activeAwardMap.has(k)) continue;
    await db.entities.AwardGrant.create({
      edition_id: editionId,
      award_key: desired.award_key,
      user_id: desired.user_id,
      participant_id: desired.participant_id || null,
      metric_value: desired.metric_value ?? null,
      note: desired.note || "",
      source: reason,
      revoked: false,
      granted_at: now,
      revoked_at: null,
    });
    grantedAwards += 1;
  }

  // Revoke medals no longer deserved
  for (const [k, row] of activeMedalMap.entries()) {
    if (!desiredMedals.has(k)) {
      await db.entities.MedalGrant.update(row.id, { revoked: true, revoked_at: now, source: reason });
      revokedMedals += 1;
    } else {
      const desired = desiredMedals.get(k);
      if (metricNumber(row.metric_value) !== metricNumber(desired.metric_value) || (row.note || "") !== (desired.note || "")) {
        await db.entities.MedalGrant.update(row.id, { metric_value: desired.metric_value, note: desired.note || "", source: reason });
      }
    }
  }
  for (const [k, desired] of desiredMedals.entries()) {
    if (activeMedalMap.has(k)) continue;
    await db.entities.MedalGrant.create({
      edition_id: editionId,
      medal_key: desired.medal_key,
      user_id: desired.user_id,
      participant_id: desired.participant_id || null,
      metric_value: desired.metric_value ?? null,
      note: desired.note || "",
      source: reason,
      revoked: false,
      granted_at: now,
      revoked_at: null,
    });
    grantedMedals += 1;
  }

  const changed = grantedAwards + revokedAwards + grantedMedals + revokedMedals;
  const shouldLog = changed > 0 || reason === "manual-recalc" || reason.startsWith("status:") || reason === "winner-changed" || reason === "award-enabled" || reason === "award-disabled";

  if (shouldLog) {
    await db.entities.AwardRecalcLog.create({
      edition_id: editionId,
      actor_user_id: actorUserId,
      actor_name: actorName || "",
      reason,
      granted_awards: grantedAwards,
      revoked_awards: revokedAwards,
      granted_medals: grantedMedals,
      revoked_medals: revokedMedals,
      summary: `Prêmios +${grantedAwards}/-${revokedAwards} · Medalhas +${grantedMedals}/-${revokedMedals}`,
    });
  }

  return {
    ok: true,
    editionId,
    grantedAwards,
    revokedAwards,
    grantedMedals,
    revokedMedals,
    changed,
    summary: `Prêmios +${grantedAwards}/-${revokedAwards} · Medalhas +${grantedMedals}/-${revokedMedals}`,
    evaluation,
  };
}

export async function getEditionAwardsState(db, editionId) {
  const bundle = await loadEditionBundle(db, editionId);
  if (!bundle.edition) return null;
  const [settingsMap, participation, awardGrants, medalGrants, logs] = await Promise.all([
    getSettingsMap(db, editionId),
    editionsParticipatedByUser(db),
    db.entities.AwardGrant.filter({ edition_id: editionId }, { limit: 2000 }).then(asArray).catch(() => []),
    db.entities.MedalGrant.filter({ edition_id: editionId }, { limit: 2000 }).then(asArray).catch(() => []),
    db.entities.AwardRecalcLog.filter({ edition_id: editionId }, { sort: "-created_date", limit: 20 }).then(asArray).catch(() => []),
  ]);

  const evaluation = evaluateEditionAwards({
    edition: bundle.edition,
    categories: bundle.categories,
    predictions: bundle.predictions,
    participants: bundle.participants,
    editionsParticipatedByUser: participation,
    settings: settingsMap,
  });

  // decorate with persisted active grants (source of truth for "concedidas")
  const activeAward = awardGrants.filter((g) => !g.revoked);
  const activeMedal = medalGrants.filter((g) => !g.revoked);
  const byUser = new Map(bundle.participants.map((p) => [p.user_id, p]));

  const awards = evaluation.awards.map((def) => {
    const grants = activeAward.filter((g) => g.award_key === def.key).map((g) => {
      const person = byUser.get(g.user_id);
      return {
        user_id: g.user_id,
        participant_id: g.participant_id,
        name: person?.display_name || "Participante",
        avatar_url: person?.avatar_url || "",
        metric_value: g.metric_value,
        note: g.note || "",
        granted_at: g.granted_at,
      };
    });
    return { ...def, winners: grants };
  });

  const medals = evaluation.medals.map((def) => {
    const grants = activeMedal.filter((g) => g.medal_key === def.key).map((g) => {
      const person = byUser.get(g.user_id);
      return {
        user_id: g.user_id,
        participant_id: g.participant_id,
        name: person?.display_name || "Participante",
        avatar_url: person?.avatar_url || "",
        metric_value: g.metric_value,
        note: g.note || "",
        granted_at: g.granted_at,
      };
    });
    return { ...def, winners: grants };
  });

  return {
    edition: { id: bundle.edition.id, name: bundle.edition.name, year: bundle.edition.year, status: bundle.edition.status },
    settings: settingsMap,
    awards,
    medals,
    stats: evaluation.stats,
    meta: evaluation.meta,
    logs,
    evaluation, // includes eligible preview
  };
}
