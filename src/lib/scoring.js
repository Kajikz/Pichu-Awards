/**
 * Regras puras do bolão: fase do evento, visibilidade dos palpites e cálculo do ranking.
 * A pontuação é sempre derivada dos palpites + resultados oficiais (nunca acumulada),
 * então corrigir um resultado nunca duplica pontos.
 *
 * A "situação" (status) escolhida pelo administrador é a fonte da verdade.
 * As datas funcionam apenas como agenda e como fallback para edições legadas.
 */

export const PHASE_LABELS = {
  draft: "Em preparação",
  voting: "Votação aberta",
  locked: "Palpites encerrados",
  live: "Transmissão ao vivo",
  finished: "Bolão encerrado",
};

export const STATUS_LABELS = {
  draft: "Em preparação",
  open: "Votação aberta",
  locked: "Palpites encerrados",
  live: "Ao vivo",
  finished: "Encerrada",
};

const VALID_STATUSES = ["draft", "open", "locked", "live", "finished"];

/** Normaliza a situação da edição. "upcoming" é legado e usa o fallback por datas. */
export function normalizeEditionStatus(status) {
  if (VALID_STATUSES.includes(status)) return status;
  if (status === "upcoming") return "upcoming";
  return "draft";
}

export function resolvePhase(edition, categories = []) {
  if (!edition) return "draft";
  const status = normalizeEditionStatus(edition.status);
  const announced = categories.filter((c) => c.winner_nominee_id).length;
  const allAnnounced = categories.length > 0 && announced === categories.length;

  // Controle manual do administrador.
  if (status === "finished" || allAnnounced) return "finished";
  if (status === "live") return "live";
  if (status === "locked") return "locked";
  if (status === "open") return "voting";
  if (status === "draft") return "draft";

  // Fallback legado ("upcoming" ou sem situação): comportamento antigo por datas.
  const now = Date.now();
  const start = edition.event_datetime ? new Date(edition.event_datetime).getTime() : null;
  const deadline = edition.predictions_deadline ? new Date(edition.predictions_deadline).getTime() : null;
  if (start !== null && now >= start) return "live";
  if (deadline !== null && now >= deadline) return "locked";
  return "voting";
}

/**
 * Palpites alheios ficam liberados quando o administrador encerra a votação
 * (ou quando a cerimônia começa). A visibilidade "enviei, então vejo quem enviou"
 * é aplicada nas consultas, comparando as cédulas dos participantes.
 */
export function isRevealed(edition) {
  if (!edition) return false;
  const status = normalizeEditionStatus(edition.status);
  if (["locked", "live", "finished"].includes(status)) return true;
  if (status === "draft" || status === "open") return false;

  // Fallback legado ("upcoming").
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