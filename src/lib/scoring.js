/**
 * Regras puras do bolão: fase do evento, visibilidade dos palpites e cálculo do ranking.
 * A pontuação é sempre derivada dos palpites + resultados oficiais (nunca acumulada),
 * então corrigir um resultado nunca duplica pontos.
 */

export const PHASE_LABELS = {
  voting: "Votação aberta",
  locked: "Palpites encerrados",
  live: "Transmissão ao vivo",
  finished: "Bolão encerrado",
};

export function resolvePhase(edition, categories = []) {
  if (!edition) return "voting";
  const now = Date.now();
  const start = edition.event_datetime ? new Date(edition.event_datetime).getTime() : null;
  const deadline = edition.predictions_deadline ? new Date(edition.predictions_deadline).getTime() : null;
  const announced = categories.filter((c) => c.winner_nominee_id).length;

  if (edition.status === "finished") return "finished";
  if (start !== null && now >= start) {
    if (categories.length > 0 && announced === categories.length) return "finished";
    return "live";
  }
  if (deadline !== null && now >= deadline) return "locked";
  return "voting";
}

/** Os palpites de todos só são liberados quando a votação do bolão é encerrada. */
export function isRevealed(edition) {
  if (!edition) return false;
  const now = Date.now();
  const deadline = edition.predictions_deadline ? new Date(edition.predictions_deadline).getTime() : null;
  const start = edition.event_datetime ? new Date(edition.event_datetime).getTime() : null;
  if (deadline !== null && now >= deadline) return true;
  if (start !== null && now >= start) return true;
  return false;
}

export function computeLeaderboard({ participants = [], categories = [], predictions = [] }) {
  const byId = new Map(categories.map((c) => [c.id, c]));
  const byUser = new Map();
  for (const pred of predictions) {
    if (!byUser.has(pred.user_id)) byUser.set(pred.user_id, []);
    byUser.get(pred.user_id).push(pred);
  }

  const rows = participants.map((participant) => {
    const mine = byUser.get(participant.user_id) || [];
    let points = 0;
    let hits = 0;
    let misses = 0;
    let heavyPoints = 0;
    let gotyHit = false;
    const picks = {};

    for (const pred of mine) {
      const category = byId.get(pred.category_id);
      if (!category) continue;
      picks[category.id] = pred.nominee_id;
      if (!category.winner_nominee_id) continue;
      if (pred.nominee_id === category.winner_nominee_id) {
        hits += 1;
        points += category.points || 0;
        if ((category.points || 0) >= 3) heavyPoints += category.points || 0;
        if (category.is_goty) gotyHit = true;
      } else {
        misses += 1;
      }
    }

    const decided = hits + misses;
    return {
      id: participant.id,
      user_id: participant.user_id,
      name: participant.display_name || "Participante",
      avatar_url: participant.avatar_url || "",
      blocked: !!participant.blocked,
      points,
      hits,
      misses,
      decided,
      heavyPoints,
      gotyHit,
      accuracy: decided ? Math.round((hits / decided) * 100) : 0,
      picks,
    };
  });

  rows.sort(
    (a, b) =>
      b.points - a.points ||
      Number(b.gotyHit) - Number(a.gotyHit) ||
      b.hits - a.hits ||
      b.heavyPoints - a.heavyPoints ||
      a.name.localeCompare(b.name, "pt-BR"),
  );

  let position = 0;
  let previousKey = null;
  rows.forEach((row, index) => {
    const key = [row.points, row.gotyHit, row.hits, row.heavyPoints].join("|");
    if (key !== previousKey) {
      position = index + 1;
      previousKey = key;
    }
    row.position = position;
    row.tied = rows.filter((r) => r !== row && r.position === row.position).length > 0;
  });

  return rows;
}