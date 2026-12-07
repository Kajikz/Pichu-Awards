import { computeLeaderboard, normalizeEditionStatus } from "@/lib/scoring";

export const SPECIAL_AWARDS = [
  { key: "grande_campeao", name: "O Grande Campeão", icon: "crown", tone: "gold", description: "Primeiro colocado no ranking final da edição.", criterion: "1º lugar no ranking (critérios de desempate do bolão)." },
  { key: "vice_campeao", name: "Vice-Campeão", icon: "medal", tone: "silver", description: "Segundo colocado no ranking final da edição.", criterion: "2º lugar no ranking." },
  { key: "medalha_bronze", name: "Medalha de Bronze", icon: "medal", tone: "bronze", description: "Terceiro colocado no ranking final da edição.", criterion: "3º lugar no ranking." },
  { key: "lanterninha", name: "O Lanterninha", icon: "skull", tone: "rust", description: "Último colocado no ranking. Pelo menos apareceu.", criterion: "Última posição no ranking (entre quem participou)." },
  { key: "desastre_ano", name: "O Desastre do Ano", icon: "flame", tone: "red", description: "O menor percentual de acertos da edição.", criterion: "Menor % de acertos entre quem teve categorias decididas (mín. 1 categoria decidida)." },
  { key: "atirador_elite", name: "O Atirador de Elite", icon: "target", tone: "cyan", description: "O maior percentual de acertos da edição.", criterion: "Maior % de acertos (mín. 3 categorias decididas para comparação justa)." },
  { key: "profeta", name: "O Profeta", icon: "sparkles", tone: "purple", description: "Dominou as categorias de maior peso.", criterion: "Maior pontuação somada em categorias de peso >= 3 pontos." },
  { key: "apostador", name: "O Apostador", icon: "dice", tone: "blue", description: "Caçou os acertos onde pouca gente olha.", criterion: "Maior quantidade de acertos em categorias que valem 1 ponto." },
  { key: "rei_goty", name: "O Rei do GOTY", icon: "trophy", tone: "gold", description: "Acertou o prêmio máximo da noite.", criterion: "Acertou a categoria Game of the Year." },
  { key: "palhaco_ano", name: "O Palhaço do Ano", icon: "clown", tone: "pink", description: "Errou com convicção impressionante.", criterion: "Maior quantidade de erros em categorias decididas." },
  { key: "lixeira_ouro", name: "Lixeira de Ouro", icon: "trash", tone: "amber", description: "O pior desempenho em pontuação total.", criterion: "Menor pontuação total entre participantes com palpite." },
  { key: "bola_cristal_quebrada", name: "Bola de Cristal Quebrada", icon: "crystal", tone: "violet", description: "Errou o GOTY e as principais categorias.", criterion: "Errou o GOTY e não acertou nenhuma categoria principal (GOTY ou >= 4 pontos), com pelo menos 1 principal decidida." },
  { key: "cemiterio_palpites", name: "Cemitério dos Palpites", icon: "ghost", tone: "slate", description: "Uma sequência de erros de dar dó.", criterion: "Maior sequência consecutiva de erros (ordem de anúncio/ordem da categoria)." },
  { key: "maria_vai_com_as_outras", name: "Maria Vai com as Outras", icon: "users", tone: "teal", description: "Foi com a maioria... e a maioria afundou junto.", criterion: "Maior nº de palpites iguais ao indicado mais votado (empate: menor % de acertos). Conta categorias com votos." },
  { key: "perdido_no_evento", name: "O Perdido no Evento", icon: "compass", tone: "orange", description: "Se perdeu justamente nas categorias principais.", criterion: "Menor quantidade de acertos nas categorias principais (GOTY ou >= 4 pontos), entre quem participou." },
  { key: "critico_cinema", name: "O Crítico de Cinema", icon: "film", tone: "rose", description: "Narrativa, direção e atuação não eram o forte.", criterion: "Maior quantidade de erros em categorias marcadas como narrativa/direção/atuação (só quando houver categorias marcadas)." },
  { key: "coracao_partido", name: "O Coração Partido", icon: "heartbreak", tone: "red", description: "Torceu com o coração e o coração perdeu.", criterion: "Maior quantidade de palpites marcados como 'favorito' que perderam (só quando houver favoritos cadastrados)." },
];

export const MEDAL_DEFINITIONS = [
  { key: "primeiro_sangue", name: "Primeiro Sangue", icon: "drop", rarity: "bronze", description: "Primeiro acerto da edição.", unlock: "Acerte a primeira categoria decidida da edição (ou esteja entre os que acertaram a 1ª decidida)." },
  { key: "na_mosca", name: "Na Mosca", icon: "target", rarity: "silver", description: "Cinco acertos consecutivos.", unlock: "Emende 5 acertos seguidos na ordem de anúncio das categorias." },
  { key: "coroado", name: "Coroado", icon: "crown", rarity: "gold", description: "Acertou o Game of the Year.", unlock: "Acerte o vencedor da categoria GOTY." },
  { key: "imparavel", name: "Imparável", icon: "zap", rarity: "silver", description: "Dez acertos no total.", unlock: "Some 10 acertos na edição." },
  { key: "perfeccionista", name: "Perfeccionista", icon: "gem", rarity: "gold", description: "Acertou todas as categorias de 4 ou 5 pontos.", unlock: "Acerte todas as categorias que valem 4 ou 5 pontos (todas decididas)." },
  { key: "sem_esperancas", name: "Sem Esperanças", icon: "cloud", rarity: "bronze", description: "Cinco erros consecutivos.", unlock: "Erre 5 categorias seguidas na ordem de anúncio." },
  { key: "veterano", name: "Veterano", icon: "shield", rarity: "silver", description: "Participou de três edições.", unlock: "Registre palpites em 3 edições (contando a atual)." },
  { key: "olho_clinico", name: "Olho Clínico", icon: "eye", rarity: "silver", description: "Acertou três categorias de peso alto.", unlock: "Acerte 3 categorias que valem pelo menos 3 pontos." },
  { key: "decepcao", name: "Decepção", icon: "broken", rarity: "bronze", description: "Errou todas as categorias de maior pontuação.", unlock: "Não acerte nenhuma categoria de 4 ou 5 pontos (com todas decididas e participação)." },
  { key: "gabaritou", name: "GABARITOU!", icon: "legend", rarity: "legendary", description: "Acertou absolutamente todas as categorias da edição.", unlock: "100% de acerto em todas as categorias válidas da edição, sem erro e sem palpite faltando." },
];

export const AWARD_BY_KEY = new Map(SPECIAL_AWARDS.map((a) => [a.key, a]));
export const MEDAL_BY_KEY = new Map(MEDAL_DEFINITIONS.map((m) => [m.key, m]));

/**
 * A situação "Encerrada" é a única que libera a revelação dos premiados.
 * A fase "finished" calculada pelos resultados (todas as categorias anunciadas)
 * não basta: o admin pode ainda estar no meio da transmissão.
 */
export function areEditionAwardsRevealed(edition) {
  return normalizeEditionStatus(edition?.status) === "finished";
}

/** Esconde os vencedores mantendo o line-up de prêmios/medalhas para a prévia pública. */
export function lockAwardsState(state) {
  if (!state) return state;
  const lock = (item) => ({ ...item, winners: [], hidden: true });
  return {
    ...state,
    awards: (state.awards || []).map(lock),
    medals: (state.medals || []).map(lock),
    stats: null,
    meta: null,
    logs: [],
    evaluation: undefined,
  };
}

const asArray = (value) => (Array.isArray(value) ? value : value?.items || []);

function decidedOrder(categories) {
  return [...categories].sort((a, b) => {
    const atA = a.announced_at ? new Date(a.announced_at).getTime() : NaN;
    const atB = b.announced_at ? new Date(b.announced_at).getTime() : NaN;
    const hasA = Number.isFinite(atA);
    const hasB = Number.isFinite(atB);
    if (hasA && hasB && atA !== atB) return atA - atB;
    if (hasA !== hasB) return hasA ? -1 : 1;
    return (a.order_index || 0) - (b.order_index || 0) || String(a.name || "").localeCompare(String(b.name || ""), "pt-BR");
  });
}

function isMainCategory(category) {
  return !!category.is_goty || (Number(category.points) || 0) >= 4;
}

function isCinemaCategory(category) {
  return !!category.is_narrative || !!category.is_direction || !!category.is_acting;
}

function metricNumber(value) {
  const n = Number(value);
  return Number.isFinite(n) ? n : 0;
}

function pushWinner(map, key, payload) {
  if (!map.has(key)) map.set(key, []);
  map.get(key).push(payload);
}

function topBy(rows, scoreFn, { min = -Infinity, direction = "max", tie = true, filter } = {}) {
  const eligible = rows
    .filter((r) => (filter ? filter(r) : true))
    .map((r) => ({ row: r, score: metricNumber(scoreFn(r)) }))
    .filter((r) => (direction === "max" ? r.score >= min : r.score <= min));
  if (!eligible.length) return [];
  const best = eligible.reduce((acc, cur) => {
    if (acc === null) return cur.score;
    return direction === "max" ? Math.max(acc, cur.score) : Math.min(acc, cur.score);
  }, null);
  const winners = eligible.filter((r) => r.score === best);
  return tie ? winners : winners.slice(0, 1);
}

export function evaluateEditionAwards({
  edition,
  categories = [],
  predictions = [],
  participants = [],
  editionsParticipatedByUser = {},
  settings = {},
}) {
  const cats = asArray(categories);
  const preds = asArray(predictions);
  const people = asArray(participants);
  const ordered = decidedOrder(cats);
  const decidedCats = ordered.filter((c) => !!c.winner_nominee_id);
  const allDecided = cats.length > 0 && decidedCats.length === cats.length;
  const mainCats = cats.filter(isMainCategory);
  const decidedMainCats = decidedCats.filter(isMainCategory);
  const decidedOnePointCats = decidedCats.filter((c) => (Number(c.points) || 0) === 1);
  const highCats = cats.filter((c) => (Number(c.points) || 0) >= 4);
  const decidedHighCats = decidedCats.filter((c) => (Number(c.points) || 0) >= 4);
  const cinemaCats = cats.filter(isCinemaCategory);
  const decidedCinemaCats = decidedCats.filter(isCinemaCategory);
  const gotyCategory = cats.find((c) => !!c.is_goty) || null;
  const gotyDecided = !!gotyCategory?.winner_nominee_id;

  const predsByUser = new Map();
  for (const p of preds) {
    if (!predsByUser.has(p.user_id)) predsByUser.set(p.user_id, []);
    predsByUser.get(p.user_id).push(p);
  }
  const predByUserCategory = new Map();
  for (const p of preds) predByUserCategory.set(`${p.user_id}::${p.category_id}`, p);

  const rows = computeLeaderboard({ participants: people, categories: cats, predictions: preds });

  const votesByCategory = new Map();
  for (const p of preds) {
    if (!votesByCategory.has(p.category_id)) votesByCategory.set(p.category_id, new Map());
    const m = votesByCategory.get(p.category_id);
    m.set(p.nominee_id, (m.get(p.nominee_id) || 0) + 1);
  }
  const majorityByCategory = new Map();
  for (const [catId, counts] of votesByCategory) {
    let max = 0;
    for (const c of counts.values()) max = Math.max(max, c);
    const top = [...counts.entries()].filter(([, c]) => c === max).map(([id]) => id);
    majorityByCategory.set(catId, { max, nomineeIds: new Set(top) });
  }

  const perUser = rows.map((row) => {
    const mine = predsByUser.get(row.user_id) || [];
    let onePointHits = 0;
    let mainHits = 0;
    let mainMisses = 0;
    let cinemaMisses = 0;
    let favoritesLost = 0;
    let majorityPicks = 0;
    let longestMissStreak = 0;
    let longestHitStreak = 0;
    let currentMissStreak = 0;
    let currentHitStreak = 0;

    for (const cat of decidedCats) {
      const pred = predByUserCategory.get(`${row.user_id}::${cat.id}`);
      if (!pred) {
        // missing pick breaks hit streak; does not count as an error streak entry
        currentHitStreak = 0;
        currentMissStreak = 0;
        continue;
      }
      const correct = pred.nominee_id === cat.winner_nominee_id;
      if (correct) {
        currentHitStreak += 1;
        currentMissStreak = 0;
        longestHitStreak = Math.max(longestHitStreak, currentHitStreak);
        if ((Number(cat.points) || 0) === 1) onePointHits += 1;
        if (isMainCategory(cat)) mainHits += 1;
      } else {
        currentMissStreak += 1;
        currentHitStreak = 0;
        longestMissStreak = Math.max(longestMissStreak, currentMissStreak);
        if (isMainCategory(cat)) mainMisses += 1;
        if (isCinemaCategory(cat)) cinemaMisses += 1;
      }

      const maj = majorityByCategory.get(cat.id);
      if (maj && maj.nomineeIds.has(pred.nominee_id)) majorityPicks += 1;
      if (pred.is_favorite && !correct) favoritesLost += 1;
    }

    const gotyPick = gotyCategory ? predByUserCategory.get(`${row.user_id}::${gotyCategory.id}`) : null;
    const gotyHitActual = !!(gotyDecided && gotyPick && gotyPick.nominee_id === gotyCategory.winner_nominee_id);
    const gotyWrong = !!(gotyDecided && gotyPick && gotyPick.nominee_id !== gotyCategory.winner_nominee_id);

    const allHighDecided = highCats.length > 0 && decidedHighCats.length === highCats.length;
    const allHighCorrect = allHighDecided && highCats.every((c) => {
      const p = predByUserCategory.get(`${row.user_id}::${c.id}`);
      return p && p.nominee_id === c.winner_nominee_id;
    });
    const allHighWrong = allHighDecided && highCats.every((c) => {
      const p = predByUserCategory.get(`${row.user_id}::${c.id}`);
      return p && c.winner_nominee_id && p.nominee_id !== c.winner_nominee_id;
    });

    const allCatsCorrect = allDecided && cats.length > 0 && cats.every((c) => {
      const p = predByUserCategory.get(`${row.user_id}::${c.id}`);
      return p && c.winner_nominee_id && p.nominee_id === c.winner_nominee_id;
    });

    const participated = mine.length > 0;
    const editionsParticipated = metricNumber(editionsParticipatedByUser[row.user_id]);

    return {
      ...row,
      onePointHits,
      mainHits,
      mainMisses,
      cinemaMisses,
      favoritesLost,
      majorityPicks,
      longestMissStreak,
      longestHitStreak,
      gotyWrong,
      gotyHitActual,
      allHighCorrect,
      allHighWrong,
      allCatsCorrect,
      participated,
      editionsParticipated,
      picksCount: mine.length,
    };
  });

  const byUser = new Map(perUser.map((p) => [p.user_id, p]));
  const participantsByUser = new Map(people.map((p) => [p.user_id, p]));
  const rankingRows = [...perUser].sort((a, b) => a.position - b.position);
  const lastPosition = rankingRows.length ? Math.max(...rankingRows.map((r) => r.position)) : null;

  const enabled = (key) => settings[key] !== false;
  const awardWinners = new Map();

  const addAward = (key, winners, noteFor) => {
    if (!enabled(key)) return;
    for (const w of winners) {
      pushWinner(awardWinners, key, {
        user_id: w.row.user_id,
        participant_id: participantsByUser.get(w.row.user_id)?.id || null,
        metric_value: w.score,
        note: typeof noteFor === "function" ? noteFor(w) : (noteFor || ""),
      });
    }
  };

  if (lastPosition !== null) {
    addAward("grande_campeao", rankingRows.filter((r) => r.position === 1 && r.participated).map((r) => ({ row: r, score: r.points })), (w) => `${w.score} pts`);
    addAward("vice_campeao", rankingRows.filter((r) => r.position === 2 && r.participated).map((r) => ({ row: r, score: r.points })), (w) => `${w.score} pts`);
    addAward("medalha_bronze", rankingRows.filter((r) => r.position === 3 && r.participated).map((r) => ({ row: r, score: r.points })), (w) => `${w.score} pts`);
    addAward("lanterninha", rankingRows.filter((r) => r.position === lastPosition && r.participated && rankingRows.length > 1).map((r) => ({ row: r, score: r.points })), (w) => `${w.score} pts`);
  }

  addAward("desastre_ano", topBy(perUser, (r) => r.accuracy, { direction: "min", filter: (r) => r.participated && r.decided > 0 }), (w) => `${w.score}% de acerto`);
  addAward("atirador_elite", topBy(perUser, (r) => r.accuracy, { direction: "max", min: 0, filter: (r) => r.participated && r.decided >= 3 }), (w) => `${w.score}% de acerto`);
  addAward("profeta", topBy(perUser, (r) => r.heavyPoints, { direction: "max", min: 1, filter: (r) => r.participated && decidedCats.some((c) => (Number(c.points) || 0) >= 3) }), (w) => `${w.score} pts em peso alto`);
  addAward("apostador", topBy(perUser, (r) => r.onePointHits, { direction: "max", min: 1, filter: (r) => r.participated && decidedOnePointCats.length > 0 }), (w) => `${w.score} acerto(s) de 1 pt`);
  addAward("rei_goty", perUser.filter((r) => r.gotyHitActual).map((r) => ({ row: r, score: 1 })), "Acertou o GOTY");
  addAward("palhaco_ano", topBy(perUser, (r) => r.misses, { direction: "max", min: 1, filter: (r) => r.participated && r.decided > 0 }), (w) => `${w.score} erro(s)`);
  addAward("lixeira_ouro", topBy(perUser, (r) => r.points, { direction: "min", filter: (r) => r.participated }), (w) => `${w.score} pts`);

  addAward(
    "bola_cristal_quebrada",
    perUser
      .filter((r) => r.participated && r.gotyWrong && decidedMainCats.length > 0 && r.mainHits === 0 && r.mainMisses > 0)
      .map((r) => ({ row: r, score: r.mainMisses })),
    (w) => `Errou GOTY e ${w.score} principal(is)`,
  );

  addAward("cemiterio_palpites", topBy(perUser, (r) => r.longestMissStreak, { direction: "max", min: 2, filter: (r) => r.participated && decidedCats.length > 0 }), (w) => `${w.score} erros seguidos`);

  addAward(
    "maria_vai_com_as_outras",
    (() => {
      const eligible = perUser.filter((r) => r.participated && r.decided > 0 && r.majorityPicks > 0);
      if (!eligible.length) return [];
      const maxMajority = Math.max(...eligible.map((r) => r.majorityPicks));
      const top = eligible.filter((r) => r.majorityPicks === maxMajority);
      const minAcc = Math.min(...top.map((r) => r.accuracy));
      return top.filter((r) => r.accuracy === minAcc).map((r) => ({ row: r, score: r.majorityPicks }));
    })(),
    (w) => `${w.score} voto(s) com a maioria`,
  );

  addAward("perdido_no_evento", topBy(perUser, (r) => r.mainHits, { direction: "min", filter: (r) => r.participated && decidedMainCats.length > 0 }), (w) => `${w.score} acerto(s) nas principais`);

  if (decidedCinemaCats.length > 0) {
    addAward("critico_cinema", topBy(perUser, (r) => r.cinemaMisses, { direction: "max", min: 1, filter: (r) => r.participated }), (w) => `${w.score} erro(s) em narrativa/direção/atuação`);
  }

  const anyFavorite = preds.some((p) => !!p.is_favorite);
  if (anyFavorite) {
    addAward("coracao_partido", topBy(perUser, (r) => r.favoritesLost, { direction: "max", min: 1, filter: (r) => r.participated }), (w) => `${w.score} favorito(s) derrotado(s)`);
  }

  const medalWinners = new Map();
  const addMedal = (key, winners, noteFor) => {
    for (const w of winners) {
      pushWinner(medalWinners, key, {
        user_id: w.row.user_id,
        participant_id: participantsByUser.get(w.row.user_id)?.id || null,
        metric_value: w.score,
        note: typeof noteFor === "function" ? noteFor(w) : (noteFor || ""),
      });
    }
  };

  if (decidedCats.length > 0) {
    const firstDecided = decidedCats[0];
    const winners = perUser.filter((r) => {
      const p = predByUserCategory.get(`${r.user_id}::${firstDecided.id}`);
      return p && p.nominee_id === firstDecided.winner_nominee_id;
    }).map((r) => ({ row: r, score: 1 }));
    addMedal("primeiro_sangue", winners, `Acertou a 1ª categoria decidida (${firstDecided.name})`);
  }

  addMedal("na_mosca", perUser.filter((r) => r.longestHitStreak >= 5).map((r) => ({ row: r, score: r.longestHitStreak })), (w) => `${w.score} acertos seguidos`);
  addMedal("coroado", perUser.filter((r) => r.gotyHitActual).map((r) => ({ row: r, score: 1 })), "Acertou o GOTY");
  addMedal("imparavel", perUser.filter((r) => r.hits >= 10).map((r) => ({ row: r, score: r.hits })), (w) => `${w.score} acertos`);
  addMedal("perfeccionista", perUser.filter((r) => r.allHighCorrect).map((r) => ({ row: r, score: highCats.length })), (w) => `${w.score}/${w.score} categorias de 4-5 pts`);
  addMedal("sem_esperancas", perUser.filter((r) => r.longestMissStreak >= 5).map((r) => ({ row: r, score: r.longestMissStreak })), (w) => `${w.score} erros seguidos`);
  addMedal("veterano", perUser.filter((r) => r.editionsParticipated >= 3).map((r) => ({ row: r, score: r.editionsParticipated })), (w) => `${w.score} edições`);
  addMedal("olho_clinico", perUser.filter((r) => {
    const count = decidedCats.filter((c) => (Number(c.points) || 0) >= 3).filter((c) => {
      const p = predByUserCategory.get(`${r.user_id}::${c.id}`);
      return p && p.nominee_id === c.winner_nominee_id;
    }).length;
    return count >= 3;
  }).map((r) => {
    const count = decidedCats.filter((c) => (Number(c.points) || 0) >= 3).filter((c) => {
      const p = predByUserCategory.get(`${r.user_id}::${c.id}`);
      return p && p.nominee_id === c.winner_nominee_id;
    }).length;
    return { row: r, score: count };
  }), (w) => `${w.score} acertos em categorias >= 3 pts`);
  addMedal("decepcao", perUser.filter((r) => r.allHighWrong).map((r) => ({ row: r, score: highCats.length })), (w) => `0/${w.score} nas categorias de 4-5 pts`);
  addMedal("gabaritou", perUser.filter((r) => r.allCatsCorrect).map((r) => ({ row: r, score: cats.length })), (w) => `${w.score}/${w.score} categorias`);

  const awardResults = SPECIAL_AWARDS.map((def) => ({
    ...def,
    enabled: enabled(def.key),
    available: def.key === "critico_cinema" ? decidedCinemaCats.length > 0 : def.key === "coracao_partido" ? anyFavorite : true,
    winners: (awardWinners.get(def.key) || []).map((w) => ({
      ...w,
      name: byUser.get(w.user_id)?.name || "Participante",
      avatar_url: byUser.get(w.user_id)?.avatar_url || "",
    })),
  }));

  const medalResults = MEDAL_DEFINITIONS.map((def) => ({
    ...def,
    winners: (medalWinners.get(def.key) || []).map((w) => ({
      ...w,
      name: byUser.get(w.user_id)?.name || "Participante",
      avatar_url: byUser.get(w.user_id)?.avatar_url || "",
    })),
  }));

  const stats = {
    totalCategories: cats.length,
    decidedCategories: decidedCats.length,
    allDecided,
    bestHitStreak: topBy(perUser, (r) => r.longestHitStreak, { min: 1, filter: (r) => r.participated && r.decided > 0 }).map((w) => ({ user_id: w.row.user_id, name: w.row.name, value: w.score })),
    worstMissStreak: topBy(perUser, (r) => r.longestMissStreak, { min: 1, filter: (r) => r.participated && r.decided > 0 }).map((w) => ({ user_id: w.row.user_id, name: w.row.name, value: w.score })),
    mostHits: topBy(perUser, (r) => r.hits, { min: 1, filter: (r) => r.participated && r.decided > 0 }).map((w) => ({ user_id: w.row.user_id, name: w.row.name, value: w.score })),
    bestAccuracy: topBy(perUser, (r) => r.accuracy, { min: 0, filter: (r) => r.participated && r.decided >= 3 }).map((w) => ({ user_id: w.row.user_id, name: w.row.name, value: w.score })),
    bestMainPerformance: topBy(perUser, (r) => r.mainHits, { min: 1, filter: (r) => r.participated && decidedMainCats.length > 0 }).map((w) => ({ user_id: w.row.user_id, name: w.row.name, value: w.score })),
  };

  return {
    editionId: edition?.id || null,
    allDecided,
    rows: perUser,
    awards: awardResults,
    medals: medalResults,
    awardWinners,
    medalWinners,
    stats,
    meta: {
      cinemaCategories: cinemaCats.length,
      favoritesMarked: preds.filter((p) => !!p.is_favorite).length,
      mainCategories: mainCats.length,
      highCategories: highCats.length,
    },
  };
}

export function summarizeWinnerNames(winners = []) {
  return winners.map((w) => w.name).filter(Boolean).join(", ");
}
