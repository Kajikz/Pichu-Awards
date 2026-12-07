import { useEffect, useMemo, useRef, useState } from "react";
import { createPortal } from "react-dom";
import confetti from "canvas-confetti";
import { Link } from "@tanstack/react-router";
import {
  ArrowRight,
  ChevronLeft,
  ChevronRight,
  Crown,
  Lock,
  RotateCcw,
  Sparkles,
  Trophy,
  X,
} from "lucide-react";
import { AWARD_ICONS, TONE, RARITY } from "@/components/awards/award-icons";
import Avatar from "@/components/shared/Avatar";
import { cn } from "@/lib/utils";

const AWARD_ORDER = [
  "atirador_elite",
  "profeta",
  "apostador",
  "rei_goty",
  "desastre_ano",
  "palhaco_ano",
  "lixeira_ouro",
  "bola_cristal_quebrada",
  "cemiterio_palpites",
  "maria_vai_com_as_outras",
  "perdido_no_evento",
  "critico_cinema",
  "coracao_partido",
  "lanterninha",
];

const PODIUM_KEYS = ["medalha_bronze", "vice_campeao", "grande_campeao"];
const MEDALS_CHAPTER = { type: "medals", chapter: "Medalhas da edição" };
const CHAPTER_LABELS = {
  awards: "Premiações especiais",
  medals: "Medalhas da edição",
  podium: "Pódio final",
};

function prefersReducedMotion() {
  if (typeof window === "undefined") return false;
  return window.matchMedia("(prefers-reduced-motion: reduce)").matches;
}

function fireConfetti(intense = false) {
  if (prefersReducedMotion()) return;
  const colors = ["#E6C97E", "#F8EDCB", "#7928CA", "#00E5FF", "#FFFFFF"];
  confetti({
    particleCount: intense ? 170 : 70,
    spread: intense ? 110 : 70,
    startVelocity: intense ? 52 : 38,
    origin: { y: intense ? 0.55 : 0.42 },
    colors,
    scalar: intense ? 1.05 : 0.9,
  });
}

function SealedEnvelope({ pending, onReveal, label = "Revelar premiado" }) {
  return (
    <div className="relative flex flex-col items-center gap-5 rounded-3xl border border-dashed border-[#E6C97E]/25 bg-[linear-gradient(160deg,rgba(230,201,126,0.06),rgba(121,40,202,0.06),rgba(0,0,0,0.3))] px-6 py-10 text-center">
      <div className="pointer-events-none absolute inset-0 overflow-hidden rounded-3xl">
        <div className="absolute -left-10 top-1/2 h-40 w-40 -translate-y-1/2 rounded-full bg-[#E6C97E]/10 blur-3xl" />
        <div className="absolute -right-10 top-1/3 h-40 w-40 rounded-full bg-[#7928CA]/15 blur-3xl" />
      </div>
      <div className={cn("relative grid h-16 w-16 place-items-center rounded-full border border-[#E6C97E]/30 bg-[#0B0C10] text-[#E6C97E]", pending && "animate-pulse")}>
        <Lock className={cn("h-7 w-7", pending && "animate-bounce")} />
      </div>
      <div className="relative">
        <p className="font-display text-sm font-bold uppercase tracking-[0.28em] text-[#E6C97E]/80">
          {pending ? "Abrindo o envelope..." : "Premiado em sigilo"}
        </p>
        <p className="mt-2 text-xs text-white/40">Nem o apresentador sabe quem está aqui dentro.</p>
      </div>
      <button
        type="button"
        onClick={onReveal}
        disabled={pending}
        className="relative inline-flex min-h-[46px] items-center gap-2 rounded-full bg-[#E6C97E] px-7 text-[11px] font-bold uppercase tracking-[0.18em] text-[#0A0B0F] transition hover:bg-[#F3DEA8] disabled:opacity-60"
      >
        <Sparkles className="h-4 w-4" /> {pending ? "Abrindo..." : label}
      </button>
    </div>
  );
}

function WinnerPlaque({ winner, tone, isMe = false, large = false, subtitle = "" }) {
  return (
    <div
      className={cn(
        "relative flex flex-col items-center gap-3 rounded-2xl border bg-[#0D0F13]/80 px-5 py-6 text-center animate-award-rise",
        tone?.ring || "border-white/15",
        large ? "sm:px-8 sm:py-8" : "",
      )}
    >
      <div className="relative">
        <div className={cn("absolute -inset-3 rounded-full blur-xl", tone?.bg || "bg-white/10")} />
        <Avatar
          name={winner.name}
          src={winner.avatar_url}
          size={large ? "xl" : "lg"}
          className={cn("relative ring-2", tone?.ring || "ring-white/20")}
        />
      </div>
      <div className="min-w-0">
        <p className={cn("font-display font-bold uppercase tracking-wide text-white", large ? "text-2xl sm:text-3xl" : "text-lg")}>
          {winner.name}
        </p>
        {isMe && (
          <span className="mt-1 inline-flex rounded-full bg-[#E6C97E]/15 px-2.5 py-0.5 text-[9px] font-bold uppercase tracking-[0.16em] text-[#E6C97E]">
            você
          </span>
        )}
        {(winner.note || subtitle) && (
          <p className="mt-1 text-[11px] text-white/40">{winner.note || subtitle}</p>
        )}
      </div>
    </div>
  );
}

export default function AwardsCeremony({
  awards = [],
  medals = [],
  editionName = "",
  editionId = "",
  meUserId = null,
  autoOpen = true,
}) {
  const [mounted, setMounted] = useState(false);
  const [open, setOpen] = useState(false);
  const [stage, setStage] = useState("intro");
  const [stepIndex, setStepIndex] = useState(0);
  const [revealed, setRevealed] = useState(false);
  const [pending, setPending] = useState(false);
  const [played, setPlayed] = useState(false);
  const timerRef = useRef(null);

  const storageKey = `pichu-awards-ceremony:${editionId || editionName || "current"}`;

  const steps = useMemo(() => {
    const playable = (award) => award && award.enabled && award.available !== false && (award.winners || []).length > 0;
    const byKey = new Map(awards.map((award) => [award.key, award]));
    const extras = awards.filter((award) => playable(award) && !AWARD_ORDER.includes(award.key) && !PODIUM_KEYS.includes(award.key));

    const specials = [...AWARD_ORDER.map((key) => byKey.get(key)), ...extras]
      .filter(playable)
      .map((award) => ({ type: "award", chapter: "awards", award }));

    const unlockedMedals = medals.filter((medal) => (medal.winners || []).length > 0);
    const medalStep = unlockedMedals.length ? [{ ...MEDALS_CHAPTER, medals: unlockedMedals }] : [];

    const podium = PODIUM_KEYS.map((key) => byKey.get(key))
      .filter(playable)
      .map((award) => ({ type: "award", chapter: "podium", award }));

    return [...specials, ...medalStep, ...podium];
  }, [awards, medals]);

  const totalAwards = steps.filter((step) => step.type === "award").length;
  const totalMedals = steps.find((step) => step.type === "medals")?.medals.length || 0;
  const current = steps[stepIndex] || null;
  const champion = useMemo(() => {
    const key = PODIUM_KEYS[PODIUM_KEYS.length - 1];
    const award = awards.find((item) => item.key === key);
    return award?.winners?.[0] || null;
  }, [awards]);

  useEffect(() => {
    setMounted(true);
  }, []);

  useEffect(() => {
    try {
      setPlayed(window.sessionStorage.getItem(storageKey) === "1");
    } catch {
      setPlayed(false);
    }
  }, [storageKey]);

  useEffect(() => () => clearTimeout(timerRef.current), []);

  useEffect(() => {
    if (!autoOpen || !steps.length) return;
    try {
      if (window.sessionStorage.getItem(storageKey) === "1") return;
      window.sessionStorage.setItem(storageKey, "1");
      setPlayed(true);
      setOpen(true);
      setStage("intro");
    } catch {
      // sessionStorage pode estar bloqueado; não abre automaticamente nesse caso
    }
  }, [autoOpen, storageKey, steps.length]);

  useEffect(() => {
    if (!open) return undefined;
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const onKey = (event) => {
      if (event.key === "Escape") closeCeremony();
    };
    window.addEventListener("keydown", onKey);
    return () => {
      document.body.style.overflow = previousOverflow;
      window.removeEventListener("keydown", onKey);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open]);

  function openCeremony() {
    try {
      window.sessionStorage.setItem(storageKey, "1");
    } catch {
      // ignore
    }
    setPlayed(true);
    setStage("intro");
    setStepIndex(0);
    setRevealed(false);
    setPending(false);
    setOpen(true);
  }

  function closeCeremony() {
    clearTimeout(timerRef.current);
    setOpen(false);
    setStage("intro");
    setStepIndex(0);
    setRevealed(false);
    setPending(false);
  }

  function revealCurrent() {
    if (pending || revealed) return;
    setPending(true);
    timerRef.current = setTimeout(() => {
      setPending(false);
      setRevealed(true);
      fireConfetti(current?.chapter === "podium");
    }, 850);
  }

  function goNext() {
    if (stepIndex >= steps.length - 1) {
      setStage("finale");
      fireConfetti(true);
      return;
    }
    setRevealed(false);
    setPending(false);
    setStepIndex((index) => index + 1);
  }

  function goPrevious() {
    if (stepIndex === 0) {
      setRevealed(false);
      setPending(false);
      setStage("intro");
      return;
    }
    setRevealed(false);
    setPending(false);
    setStepIndex((index) => index - 1);
  }

  function restart() {
    clearTimeout(timerRef.current);
    setStepIndex(0);
    setRevealed(false);
    setPending(false);
    setStage("intro");
  }

  function startCeremony() {
    if (!steps.length) return;
    setStage("steps");
    setStepIndex(0);
    setRevealed(false);
    setPending(false);
  }

  if (!steps.length) {
    return (
      <section className="rounded-2xl border border-[#E6C97E]/20 bg-[#0D0F13]/80 p-6">
        <p className="flex items-center gap-2 text-[10px] font-bold uppercase tracking-[0.24em] text-[#E6C97E]/80">
          <Sparkles className="h-4 w-4" /> Premiações da edição
        </p>
        <p className="mt-3 text-sm text-white/45">
          Nenhuma premiação foi concedida nesta edição. Quando houver resultados suficientes, elas aparecem aqui.
        </p>
      </section>
    );
  }

  const progress = stage === "finale" ? 100 : stage === "steps" ? Math.round(((stepIndex + (revealed ? 1 : 0)) / steps.length) * 100) : 0;

  const overlay = open && mounted ? (
    createPortal(
      <div
        role="dialog"
        aria-modal="true"
        aria-label={`Cerimônia de premiação${editionName ? ` de ${editionName}` : ""}`}
        className="fixed inset-0 z-[120] overflow-y-auto overscroll-contain bg-[#05060A]"
      >
        <div className="relative min-h-[100dvh] overflow-hidden">
          <div className="pointer-events-none absolute inset-0 spotlight-gold opacity-90" />
          <div className="pointer-events-none absolute inset-0 vignette" />
          <div className="pointer-events-none absolute inset-0 grain" />
          <div className="pointer-events-none absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-[#E6C97E]/80 to-transparent" />

          <div className="relative mx-auto flex min-h-[100dvh] w-full max-w-4xl flex-col px-4 py-5 sm:px-8 sm:py-8">
            <header className="flex items-center justify-between gap-4">
              <div className="min-w-0">
                <p className="text-[9px] font-bold uppercase tracking-[0.38em] text-[#E6C97E]/75">Pichu Awards</p>
                <p className="mt-1 truncate font-display text-sm font-semibold text-white/70">{editionName || "Cerimônia"}</p>
              </div>
              <button
                type="button"
                onClick={closeCeremony}
                className="grid h-10 w-10 shrink-0 place-items-center rounded-full border border-white/12 text-white/50 transition hover:border-white/30 hover:text-white"
                aria-label="Fechar cerimônia"
              >
                <X className="h-4 w-4" />
              </button>
            </header>

            {stage !== "intro" && (
              <div className="mt-5">
                <div className="h-1 w-full overflow-hidden rounded-full bg-white/10">
                  <div
                    className="h-full rounded-full bg-[linear-gradient(90deg,#7928CA,#E6C97E,#00E5FF)] transition-all duration-500"
                    style={{ width: `${progress}%` }}
                  />
                </div>
                {stage === "steps" && (
                  <div className="mt-2 flex items-center justify-between text-[10px] uppercase tracking-[0.18em] text-white/35">
                    <span>{CHAPTER_LABELS[current?.chapter] || "Premiação"}</span>
                    <span>
                      {stepIndex + 1} de {steps.length}
                    </span>
                  </div>
                )}
              </div>
            )}

            <main className="flex flex-1 flex-col justify-center py-8">
              {stage === "intro" && (
                <div className="mx-auto max-w-2xl text-center">
                  <div className="mx-auto grid h-20 w-20 place-items-center rounded-full border border-[#E6C97E]/30 bg-[#0D0F13] text-[#E6C97E] shadow-[0_0_60px_rgba(230,201,126,0.25)]">
                    <Trophy className="h-9 w-9" />
                  </div>
                  <p className="mt-7 text-[10px] font-bold uppercase tracking-[0.45em] text-[#E6C97E]/80">A grande noite</p>
                  <h2 className="mt-3 font-display text-[clamp(2.2rem,7vw,4rem)] font-bold uppercase leading-none tracking-tight text-white text-gold-glow">
                    {editionName || "Cerimônia"}
                  </h2>
                  <p className="mx-auto mt-5 max-w-xl text-sm leading-relaxed text-white/55">
                    {totalAwards} prêmio{totalAwards === 1 ? "" : "s"}
                    {totalMedals ? ` e ${totalMedals} medalha${totalMedals === 1 ? "" : "s"} desbloqueada${totalMedals === 1 ? "" : "s"}` : ""}.
                    Cada envelope só abre no seu clique. Sem pressa, sem spoiler.
                  </p>
                  <div className="mt-9 flex flex-col items-center justify-center gap-3 sm:flex-row">
                    <button
                      type="button"
                      onClick={startCeremony}
                      className="inline-flex min-h-[50px] w-full items-center justify-center gap-2 rounded-full bg-[#E6C97E] px-8 text-[11px] font-bold uppercase tracking-[0.2em] text-[#0A0B0F] transition hover:bg-[#F3DEA8] sm:w-auto"
                    >
                      <Sparkles className="h-4 w-4" /> Abrir os envelopes
                    </button>
                    <button
                      type="button"
                      onClick={closeCeremony}
                      className="inline-flex min-h-[50px] w-full items-center justify-center gap-2 rounded-full border border-white/15 px-6 text-[11px] font-semibold uppercase tracking-[0.16em] text-white/60 transition hover:border-white/30 hover:text-white sm:w-auto"
                    >
                      Ver resultados direto
                    </button>
                  </div>
                </div>
              )}

              {stage === "steps" && current && (
                <div className="mx-auto w-full max-w-2xl">
                  {current.type === "award" && (
                    <AwardStep
                      award={current.award}
                      revealed={revealed}
                      pending={pending}
                      onReveal={revealCurrent}
                      meUserId={meUserId}
                    />
                  )}
                  {current.type === "medals" && (
                    <MedalsStep
                      medals={current.medals}
                      revealed={revealed}
                      pending={pending}
                      onReveal={revealCurrent}
                      meUserId={meUserId}
                    />
                  )}

                  <div className="mt-8 flex flex-wrap items-center justify-between gap-3">
                    <button
                      type="button"
                      onClick={goPrevious}
                      disabled={pending}
                      className="inline-flex min-h-[44px] items-center gap-1.5 rounded-full border border-white/12 px-4 text-[10px] font-semibold uppercase tracking-[0.14em] text-white/60 transition hover:border-white/25 hover:text-white disabled:opacity-40"
                    >
                      <ChevronLeft className="h-4 w-4" /> Anterior
                    </button>
                    <div className="flex items-center gap-2">
                      {!revealed && (
                        <button
                          type="button"
                          onClick={goNext}
                          disabled={pending}
                          className="inline-flex min-h-[44px] items-center gap-1.5 rounded-full border border-white/12 px-4 text-[10px] font-semibold uppercase tracking-[0.14em] text-white/50 transition hover:text-white disabled:opacity-40"
                        >
                          Pular
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={goNext}
                        className="inline-flex min-h-[44px] items-center gap-1.5 rounded-full border border-[#E6C97E]/35 bg-[#E6C97E]/10 px-5 text-[10px] font-semibold uppercase tracking-[0.14em] text-[#E6C97E] transition hover:bg-[#E6C97E]/20"
                      >
                        {stepIndex >= steps.length - 1
                          ? revealed
                            ? "Encerrar cerimônia"
                            : "Pular e encerrar"
                          : revealed
                            ? "Próximo"
                            : "Avançar"}
                        <ChevronRight className="h-4 w-4" />
                      </button>
                    </div>
                  </div>
                </div>
              )}

              {stage === "finale" && (
                <div className="mx-auto max-w-2xl text-center">
                  <div className="mx-auto grid h-24 w-24 place-items-center rounded-full border border-[#E6C97E]/35 bg-[#0D0F13] text-[#E6C97E] shadow-[0_0_80px_rgba(230,201,126,0.28)]">
                    <Crown className="h-11 w-11" />
                  </div>
                  <p className="mt-7 text-[10px] font-bold uppercase tracking-[0.45em] text-[#E6C97E]/80">Fim da cerimônia</p>
                  <h2 className="mt-3 font-display text-[clamp(2rem,6vw,3.4rem)] font-bold uppercase leading-none tracking-tight text-white text-gold-glow">
                    {champion ? champion.name : editionName || "É isso, pessoal"}
                  </h2>
                  <p className="mx-auto mt-4 max-w-lg text-sm leading-relaxed text-white/55">
                    {champion
                      ? "O Grande Campeão do bolão. Glória eterna — e nenhum ponto extra, porque aqui prêmio é só zoeira."
                      : "Todos os envelopes foram abertos. A glória (e a vergonha) agora vive no Hall da Fama."}
                  </p>

                  <div className="mt-9 flex flex-col items-center justify-center gap-3 sm:flex-row">
                    <button
                      type="button"
                      onClick={restart}
                      className="inline-flex min-h-[48px] w-full items-center justify-center gap-2 rounded-full border border-white/15 px-6 text-[11px] font-semibold uppercase tracking-[0.16em] text-white/70 transition hover:border-white/30 hover:text-white sm:w-auto"
                    >
                      <RotateCcw className="h-4 w-4" /> Rever cerimônia
                    </button>
                    <button
                      type="button"
                      onClick={closeCeremony}
                      className="inline-flex min-h-[48px] w-full items-center justify-center gap-2 rounded-full bg-[#E6C97E] px-7 text-[11px] font-bold uppercase tracking-[0.18em] text-[#0A0B0F] transition hover:bg-[#F3DEA8] sm:w-auto"
                    >
                      Ver classificação final <ArrowRight className="h-4 w-4" />
                    </button>
                  </div>
                  <Link
                    to="/hall-da-fama"
                    onClick={closeCeremony}
                    className="mt-5 inline-flex items-center gap-1.5 text-[10px] font-semibold uppercase tracking-[0.2em] text-[#E6C97E]/70 transition hover:text-[#E6C97E]"
                  >
                    <Trophy className="h-3.5 w-3.5" /> Abrir o Hall da Fama
                  </Link>
                </div>
              )}
            </main>

            <footer className="pb-2 text-center text-[9px] uppercase tracking-[0.24em] text-white/25">
              Pichu Awards · premiações não valem pontos
            </footer>
          </div>
        </div>
      </div>,
      document.body,
    )
  ) : null;

  return (
    <>
      <section className="relative overflow-hidden rounded-3xl border border-[#E6C97E]/25 bg-[#0B0C10] p-6 sm:p-8">
        <div className="pointer-events-none absolute inset-0 spotlight-gold opacity-80" />
        <div className="pointer-events-none absolute inset-0 grain" />
        <div className="pointer-events-none absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-[#E6C97E]/70 to-transparent" />
        <div className="relative flex flex-wrap items-center justify-between gap-5">
          <div>
            <p className="flex items-center gap-2 text-[10px] font-bold uppercase tracking-[0.32em] text-[#E6C97E]/85">
              <Sparkles className="h-4 w-4" /> Cerimônia de premiação
            </p>
            <h2 className="mt-2 font-display text-[clamp(1.4rem,3.5vw,2.1rem)] font-bold uppercase tracking-tight text-white">
              A noite dos premiados
            </h2>
            <p className="mt-2 max-w-lg text-sm text-white/45">
              {totalAwards} prêmio{totalAwards === 1 ? "" : "s"}
              {totalMedals ? ` · ${totalMedals} medalha${totalMedals === 1 ? "" : "s"}` : ""} — cada envelope abre com um clique.
            </p>
          </div>
          <button
            type="button"
            onClick={openCeremony}
            className="inline-flex min-h-[48px] items-center gap-2 rounded-full bg-[#E6C97E] px-6 text-[10px] font-bold uppercase tracking-[0.18em] text-[#0A0B0F] transition hover:bg-[#F3DEA8]"
          >
            {played ? <RotateCcw className="h-4 w-4" /> : <Sparkles className="h-4 w-4" />}
            {played ? "Rever cerimônia" : "Abrir a cerimônia"}
          </button>
        </div>
      </section>
      {overlay}
    </>
  );
}

function AwardStep({ award, revealed, pending, onReveal, meUserId }) {
  const Icon = AWARD_ICONS[award.icon] || AWARD_ICONS.trophy;
  const tone = TONE[award.tone] || TONE.gold;
  const winners = award.winners || [];
  const isPodium = PODIUM_KEYS.includes(award.key);

  return (
    <div className="text-center">
      <div className={cn("mx-auto grid h-20 w-20 place-items-center rounded-3xl border", tone.ring, tone.bg, tone.text)}>
        <Icon className="h-9 w-9" />
      </div>
      <p className="mt-6 text-[10px] font-bold uppercase tracking-[0.36em] text-white/35">
        {isPodium ? "Pódio final" : "Premiação especial"}
      </p>
      <h3 className="mt-2 font-display text-[clamp(1.6rem,5vw,2.8rem)] font-bold uppercase leading-tight tracking-tight text-white">
        {award.name}
      </h3>
      <p className="mx-auto mt-3 max-w-lg text-sm leading-relaxed text-white/50">{award.description}</p>
      <p className="mx-auto mt-2 max-w-lg text-[11px] leading-relaxed text-white/30">{award.criterion}</p>

      <div className="mt-7" aria-live="polite">
        {revealed ? (
          <div className={cn("grid gap-3", winners.length > 1 ? "sm:grid-cols-2" : "")}>
            {winners.map((winner) => (
              <WinnerPlaque
                key={`${award.key}-${winner.user_id}`}
                winner={winner}
                tone={tone}
                isMe={!!meUserId && winner.user_id === meUserId}
                large={isPodium && award.key === "grande_campeao"}
              />
            ))}
          </div>
        ) : (
          <SealedEnvelope pending={pending} onReveal={onReveal} />
        )}
      </div>
    </div>
  );
}

function MedalsStep({ medals, revealed, pending, onReveal, meUserId }) {
  return (
    <div className="text-center">
      <div className="mx-auto grid h-20 w-20 place-items-center rounded-3xl border border-[#E6C97E]/30 bg-[#E6C97E]/10 text-[#E6C97E]">
        <Trophy className="h-9 w-9" />
      </div>
      <p className="mt-6 text-[10px] font-bold uppercase tracking-[0.36em] text-white/35">Conquistas permanentes</p>
      <h3 className="mt-2 font-display text-[clamp(1.6rem,5vw,2.8rem)] font-bold uppercase leading-tight tracking-tight text-white">
        Quadro de medalhas
      </h3>
      <p className="mx-auto mt-3 max-w-lg text-sm leading-relaxed text-white/50">
        {medals.length} medalha{medals.length === 1 ? "" : "s"} desbloqueada{medals.length === 1 ? "" : "s"} nesta edição.
      </p>

      <div className="mt-7" aria-live="polite">
        {revealed ? (
          <div className="grid gap-3 text-left sm:grid-cols-2">
            {medals.map((medal) => {
              const Icon = AWARD_ICONS[medal.icon] || AWARD_ICONS.trophy;
              const rarity = RARITY[medal.rarity] || RARITY.bronze;
              return (
                <div key={medal.key} className={cn("rounded-2xl border bg-[#0D0F13]/80 p-4 animate-award-rise", rarity.ring)}>
                  <div className="flex items-center gap-2.5">
                    <div className={cn("grid h-10 w-10 shrink-0 place-items-center rounded-xl border", rarity.ring, rarity.bg, rarity.text)}>
                      <Icon className="h-5 w-5" />
                    </div>
                    <div className="min-w-0">
                      <p className="font-display text-xs font-bold uppercase tracking-wide text-white">{medal.name}</p>
                      <p className={cn("text-[9px] font-semibold uppercase tracking-[0.14em]", rarity.text)}>{rarity.label}</p>
                    </div>
                  </div>
                  <p className="mt-2 text-[10px] leading-relaxed text-white/35">{medal.description}</p>
                  <div className="mt-3 flex flex-wrap gap-1.5 border-t border-white/[0.06] pt-2.5">
                    {(medal.winners || []).map((winner) => (
                      <span
                        key={`${medal.key}-${winner.user_id}`}
                        className="inline-flex items-center gap-1.5 rounded-full border border-white/10 bg-white/[0.03] px-2 py-1 text-[10px] text-white/75"
                      >
                        <Avatar name={winner.name} src={winner.avatar_url} className="h-4 w-4 text-[7px]" />
                        {winner.name}
                        {meUserId && winner.user_id === meUserId ? <span className="text-[#E6C97E]">· você</span> : null}
                      </span>
                    ))}
                  </div>
                </div>
              );
            })}
          </div>
        ) : (
          <SealedEnvelope pending={pending} onReveal={onReveal} label="Revelar o quadro de medalhas" />
        )}
      </div>
    </div>
  );
}
