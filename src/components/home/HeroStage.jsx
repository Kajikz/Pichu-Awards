import { Link } from "@tanstack/react-router";
import { ArrowRight } from "lucide-react";
import Countdown from "@/components/home/Countdown";
import PhaseBadge from "@/components/shared/PhaseBadge";

export default function HeroStage({
  phase,
  phaseLabel,
  eyebrow,
  tagline,
  eventTarget,
  cta,
}) {
  return (
    <section className="relative isolate overflow-hidden border-b border-white/[0.06]">
      <div className="absolute inset-0 stage-mesh" />
      <div className="absolute inset-0 spotlight-gold" />
      <div className="absolute -left-40 top-6 h-80 w-80 rounded-full bg-[#7928CA]/16 blur-[120px]" />
      <div className="absolute -right-24 bottom-0 h-80 w-80 rounded-full bg-[#E6C97E]/10 blur-[130px]" />
      <div className="grain absolute inset-0" />
      <div className="vignette absolute inset-0" />

      <div className="relative mx-auto max-w-6xl px-5 py-12 sm:px-8 sm:py-16">
        <div className="max-w-3xl">
          <div className="flex flex-wrap items-center gap-3">
            <PhaseBadge phase={phase} label={phaseLabel} />
            <p className="text-[10px] font-medium uppercase tracking-[0.35em] text-[#D9BE7C]/75 sm:text-[11px]">
              {eyebrow}
            </p>
          </div>

          <h1 className="mt-6 font-display leading-[0.9] text-white">
            <span className="block text-[clamp(2.8rem,8.5vw,5.6rem)] tracking-[-0.02em]">Pichu</span>
            <span className="gold-text mt-1 block text-[clamp(2.8rem,8.5vw,5.6rem)] italic tracking-[-0.02em]">
              Awards
            </span>
          </h1>

          <p className="mt-5 max-w-xl text-sm leading-relaxed text-white/50 sm:text-[0.98rem]">
            {tagline || "Uma noite para consagrar os melhores — e provar quem entende de jogo."}
          </p>

          <div className="mt-8 flex flex-col items-start gap-6 sm:flex-row sm:items-end sm:justify-between">
            <div>
              <p className="mb-2 text-[10px] font-medium uppercase tracking-[0.3em] text-white/35">
                {phase === "finished" ? "Cerimônia encerrada" : "Contagem para a cerimônia"}
              </p>
              <Countdown target={eventTarget} />
            </div>

            <Link
              to={cta.to}
              className="group inline-flex min-h-[48px] items-center gap-2.5 rounded-full bg-gradient-to-r from-[#F6E7B8] via-[#E6C97E] to-[#C9A250] px-7 text-[11px] font-bold uppercase tracking-[0.18em] text-[#0A0B0F] transition hover:brightness-110 glow-gold"
            >
              {cta.label}
              <ArrowRight className="h-4 w-4 transition group-hover:translate-x-1" />
            </Link>
          </div>
        </div>
      </div>
    </section>
  );
}
