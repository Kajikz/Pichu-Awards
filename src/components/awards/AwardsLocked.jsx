import { Lock, Sparkles, Trophy } from "lucide-react";
import { cn } from "@/lib/utils";

/**
 * Teaser público enquanto a edição não está "Encerrada".
 * Mostra que existem premiações, mas mantém todos os vencedores lacrados.
 */
export default function AwardsLocked({ awards = [], medals = [], editionName = "" }) {
  const enabledAwards = awards.filter((award) => award.enabled && award.available !== false);
  const availableMedals = medals.filter((medal) => medal.available !== false);
  const total = enabledAwards.length + availableMedals.length;
  const envelopes = Math.max(6, Math.min(12, total || 6));

  return (
    <section className="relative overflow-hidden rounded-3xl border border-[#E6C97E]/20 bg-[#0B0C10] p-6 sm:p-8">
      <div className="pointer-events-none absolute inset-0 spotlight-gold opacity-80" />
      <div className="pointer-events-none absolute inset-0 grain" />
      <div className="pointer-events-none absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-[#E6C97E]/70 to-transparent" />

      <div className="relative">
        <p className="flex items-center justify-center gap-2 text-[10px] font-bold uppercase tracking-[0.4em] text-[#E6C97E]/85">
          <Lock className="h-3.5 w-3.5" /> premiações lacradas
        </p>
        <h2 className="mt-3 text-center font-display text-[clamp(1.5rem,4vw,2.4rem)] font-bold uppercase tracking-tight text-white">
          A cerimônia ainda não começou
        </h2>
        <p className="mx-auto mt-3 max-w-xl text-center text-sm leading-relaxed text-white/50">
          {editionName ? `Os prêmios de ${editionName}` : "Os prêmios desta edição"} só serão revelados quando o
          administrador encerrar a edição. Até lá, todos os envelopes ficam lacrados.
        </p>

        <div className="mx-auto mt-7 grid max-w-3xl grid-cols-3 gap-2 sm:grid-cols-4 sm:gap-3">
          {Array.from({ length: envelopes }).map((_, index) => (
            <div
              key={index}
              className={cn(
                "relative flex aspect-[4/3] flex-col items-center justify-center gap-1.5 overflow-hidden rounded-xl border border-[#E6C97E]/15 bg-[linear-gradient(150deg,rgba(230,201,126,0.07),rgba(121,40,202,0.06),rgba(0,0,0,0.2))]",
                index % 3 === 1 && "translate-y-1.5",
              )}
            >
              <div className="absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-white/20 to-transparent" />
              <Lock className="h-4 w-4 text-[#E6C97E]/45" />
              <span className="font-display text-[10px] font-bold uppercase tracking-[0.2em] text-white/25">lacrado</span>
            </div>
          ))}
        </div>

        {total > 0 && (
          <p className="mt-6 flex flex-wrap items-center justify-center gap-x-5 gap-y-2 text-center text-[11px] uppercase tracking-[0.16em] text-white/35">
            <span className="inline-flex items-center gap-1.5">
              <Sparkles className="h-3.5 w-3.5 text-[#E6C97E]/60" /> {enabledAwards.length} prêmios
            </span>
            <span className="inline-flex items-center gap-1.5">
              <Trophy className="h-3.5 w-3.5 text-[#00E5FF]/60" /> {availableMedals.length} medalhas
            </span>
          </p>
        )}

        <p className="mt-5 text-center text-[10px] uppercase tracking-[0.22em] text-white/25">
          Nada aqui altera a pontuação do bolão
        </p>
      </div>
    </section>
  );
}
