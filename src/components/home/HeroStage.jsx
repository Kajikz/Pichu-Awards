import { Link } from "@tanstack/react-router";
import { ArrowRight, Users, ListChecks } from "lucide-react";
import Countdown from "@/components/home/Countdown";
import PhaseBadge from "@/components/shared/PhaseBadge";

export default function HeroStage({
  phase,
  phaseLabel,
  eyebrow,
  tagline,
  eventTarget,
  cta,
  participants,
  selected,
  total,
}) {
  return (
    <section className="relative isolate overflow-hidden border-b border-white/[0.06]">
      <div className="absolute inset-0 stage-mesh" />
      <div className="absolute inset-0 spotlight-gold" />
      <div className="absolute -left-40 top-6 h-96 w-96 rounded-full bg-[#7928CA]/18 blur-[130px]" />
      <div className="absolute -right-24 bottom-0 h-[26rem] w-[26rem] rounded-full bg-[#E6C97E]/10 blur-[140px]" />
      <div className="grain absolute inset-0" />
      <div className="vignette absolute inset-0" />

      <div className="relative mx-auto flex min-h-[88svh] max-w-6xl flex-col justify-center px-5 py-16 sm:px-8 sm:py-24">
        <PhaseBadge phase={phase} label={phaseLabel} className="mb-8 self-start" />

        <p className="mb-6 text-[10px] font-medium uppercase tracking-[0.5em] text-[#D9BE7C]/80 sm:text-[11px]">
          {eyebrow}
        </p>

        <h1 className="font-display leading-[0.88] text-white">
          <span className="block text-[clamp(3.2rem,10vw,7rem)] tracking-[-0.02em]">Pichu</span>
          <span className="gold-text mt-1 block text-[clamp(3.2rem,10vw,7rem)] italic tracking-[-0.02em]">
            Awards
          </span>
        </h1>

        <p className="mt-6 max-w-xl text-[clamp(0.9rem,1.6vw,1.05rem)] leading-relaxed text-white/50">
          {tagline || "Uma noite para consagrar os melhores — e provar quem entende de jogo."}
        </p>

        <div className="mt-10">
          <p className="mb-3 text-[10px] font-medium uppercase tracking-[0.34em] text-white/35">
            {phase === "finished" ? "Evento encerrado" : "Contagem regressiva para a cerimônia"}
          </p>
          <Countdown target={eventTarget} />
        </div>

        <div className="mt-10 flex flex-wrap items-center gap-3">
          <Link
            to={cta.to}
            className="group inline-flex min-h-[54px] items-center gap-2.5 rounded-full bg-gradient-to-r from-[#F6E7B8] via-[#E6C97E] to-[#C9A250] px-8 text-[11px] font-bold uppercase tracking-[0.2em] text-[#0A0B0F] transition hover:brightness-110 glow-gold"
          >
            {cta.label}
            <ArrowRight className="h-4 w-4 transition group-hover:translate-x-1" />
          </Link>

          <div className="flex flex-wrap items-center gap-4 text-[11px] text-white/45">
            <span className="inline-flex items-center gap-1.5">
              <Users className="h-3.5 w-3.5 text-[#00E5FF]/70" />
              {participants} participantes
            </span>
            <span className="inline-flex items-center gap-1.5">
              <ListChecks className="h-3.5 w-3.5 text-[#E6C97E]/70" />
              {selected} de {total} categorias preenchidas
            </span>
          </div>
        </div>
      </div>
    </section>
  );
}