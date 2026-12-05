import { CheckCircle2, Clock3 } from "lucide-react";
import { PHASE_LABELS } from "@/lib/scoring";

export default function CurrentStanding({ standing, submitted = false }) {
  if (!standing) {
    return (
      <div className="rounded-2xl border border-dashed border-white/12 px-5 py-6 text-sm text-white/40">
        Ainda sem palpites na edição atual.
      </div>
    );
  }

  return (
    <div className="relative overflow-hidden rounded-2xl border border-[#E6C97E]/20 bg-gradient-to-br from-[#151109] via-[#0D0F13] to-[#0B0C10] p-5">
      <span className="pointer-events-none absolute inset-x-0 top-0 h-px gold-rule" aria-hidden="true" />
      <div className="flex flex-wrap items-center justify-between gap-5">
        <div className="min-w-0">
          <p className="text-[10px] font-semibold uppercase tracking-[0.26em] text-[#E6C97E]/80">edição atual</p>
          <p className="mt-1.5 font-display text-lg text-white">{standing.editionName}</p>
          <p className="mt-1 text-[10px] uppercase tracking-[0.16em] text-white/35">
            {PHASE_LABELS[standing.phase]} · {standing.selected} de {standing.total} categorias preenchidas
          </p>
          <p
            className={`mt-2 inline-flex items-center gap-1.5 text-[10px] font-semibold uppercase tracking-[0.14em] ${
              submitted ? "text-[#6EE7B7]" : "text-[#FCD34D]"
            }`}
          >
            {submitted ? <CheckCircle2 className="h-3.5 w-3.5" /> : <Clock3 className="h-3.5 w-3.5" />}
            {submitted ? "Cédula enviada" : "Cédula não enviada"}
          </p>
        </div>
        <div className="flex items-center gap-7">
          <div className="text-right">
            <p className="font-display text-2xl font-bold tabular-nums text-[#E6C97E]">{standing.points}</p>
            <p className="text-[9px] uppercase tracking-[0.18em] text-white/35">pontos</p>
          </div>
          <div className="text-right">
            <p className="font-display text-2xl font-bold tabular-nums text-white">{standing.position}º</p>
            <p className="text-[9px] uppercase tracking-[0.18em] text-white/35">posição</p>
          </div>
        </div>
      </div>
    </div>
  );
}
