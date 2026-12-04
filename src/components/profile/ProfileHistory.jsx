import { Check, X, Clock, Lock } from "lucide-react";
import { PHASE_LABELS } from "@/lib/scoring";

export default function ProfileHistory({
  history = [],
  emptyLabel = "Nenhum palpite registrado ainda.",
  picksLabel = "Ver palpites",
}) {
  if (!history.length) {
    return (
      <div className="rounded-2xl border border-dashed border-white/12 px-5 py-10 text-sm text-white/40">
        {emptyLabel}
      </div>
    );
  }

  return (
    <div className="space-y-3">
      {history.map((entry) => (
        <article key={entry.editionId} className="rounded-2xl border border-white/10 bg-[#0D0F13]/80 p-5">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div className="min-w-0">
              <p className="flex flex-wrap items-center gap-2 font-display text-base uppercase tracking-wide text-white">
                {entry.editionName}
                {entry.isCurrent && (
                  <span className="rounded-full border border-[#E6C97E]/35 px-2 py-0.5 text-[9px] font-semibold uppercase tracking-[0.16em] text-[#E6C97E]">
                    atual
                  </span>
                )}
              </p>
              <p className="mt-1 text-[10px] uppercase tracking-[0.18em] text-white/35">
                {PHASE_LABELS[entry.phase]} · {entry.selected}/{entry.total} categorias · {entry.position}º lugar
              </p>
            </div>
            <div className="flex items-baseline gap-4 text-xs">
              <span className="text-[#10B981]">{entry.hits} acertos</span>
              <span className="text-[#EF4444]">{entry.misses} erros</span>
              <span className="font-display text-xl font-bold tabular-nums text-[#E6C97E]">{entry.points}</span>
            </div>
          </div>

          {entry.revealed ? (
            <details className="group mt-3">
              <summary className="cursor-pointer text-[11px] font-semibold uppercase tracking-[0.16em] text-white/40 transition hover:text-[#E6C97E]">
                {picksLabel}
              </summary>
              <ul className="mt-3 space-y-1.5">
                {entry.picks.map((pick, index) => (
                  <li key={index} className="flex items-center gap-2 text-xs">
                    {pick.correct === true ? (
                      <Check className="h-3.5 w-3.5 shrink-0 text-[#10B981]" />
                    ) : pick.correct === false ? (
                      <X className="h-3.5 w-3.5 shrink-0 text-[#EF4444]" />
                    ) : (
                      <Clock className="h-3.5 w-3.5 shrink-0 text-white/25" />
                    )}
                    <span className="min-w-0 flex-1 truncate text-white/50">{pick.categoryName}</span>
                    <span className="truncate font-medium text-white/80">{pick.nomineeName}</span>
                  </li>
                ))}
              </ul>
            </details>
          ) : (
            <p className="mt-3 flex items-center gap-2 text-[11px] text-white/30">
              <Lock className="h-3 w-3" /> Os palpites ficam visíveis quando a cerimônia começar.
            </p>
          )}
        </article>
      ))}
    </div>
  );
}