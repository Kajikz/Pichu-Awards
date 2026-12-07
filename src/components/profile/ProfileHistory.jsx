import { Link } from "@tanstack/react-router";
import { Archive, Check, X, Clock, Lock, EyeOff } from "lucide-react";
import { PHASE_LABELS } from "@/lib/scoring";

function VisibilityNote({ entry, isMe }) {
  if (entry.revealed) return null;

  if (!entry.targetSubmitted) {
    return (
      <p className="mt-4 flex items-center gap-2 rounded-lg border border-[#F59E0B]/20 bg-[#F59E0B]/[0.06] px-3 py-2 text-[11px] text-[#FCD34D]/90">
        <EyeOff className="h-3.5 w-3.5 shrink-0" /> Este participante ainda não enviou os palpites desta edição.
      </p>
    );
  }

  if (entry.visibility === "viewer_pending") {
    return (
      <div className="mt-4 rounded-lg border border-white/10 bg-white/[0.03] px-3 py-3 text-[11px] text-white/55">
        <p className="flex items-center gap-2">
          <Lock className="h-3.5 w-3.5 shrink-0 text-[#E6C97E]" /> Envie seus palpites para ver as escolhas deste
          participante.
        </p>
        {!isMe && (
          <Link
            to="/palpites"
            className="mt-2 inline-flex text-[10px] font-semibold uppercase tracking-[0.16em] text-[#E6C97E] hover:text-[#F3DEA8]"
          >
            Ir para meus palpites →
          </Link>
        )}
      </div>
    );
  }

  return (
    <p className="mt-4 flex items-center gap-2 text-[11px] text-white/35">
      <Lock className="h-3.5 w-3.5 shrink-0" /> Os palpites ficam visíveis após o envio ou quando o prazo encerrar.
    </p>
  );
}

export default function ProfileHistory({
  history = [],
  emptyLabel = "Nenhum palpite registrado ainda.",
  picksLabel = "Ver palpites",
  isMe = false,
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
      {history.map((entry) => {
        const isArchive = !!entry.isArchive;
        return (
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
                  {isArchive && (
                    <span className="inline-flex items-center gap-1 rounded-full border border-white/15 bg-white/[0.04] px-2 py-0.5 text-[9px] font-semibold uppercase tracking-[0.16em] text-white/55">
                      <Archive className="h-2.5 w-2.5" /> acervo
                    </span>
                  )}
                </p>
                <p className="mt-1 text-[10px] uppercase tracking-[0.18em] text-white/35">
                  {isArchive
                    ? `Sessão do acervo · ${entry.position}º lugar${entry.position === 1 ? " · campeão" : ""}`
                    : `${PHASE_LABELS[entry.phase]} · ${entry.selected}/${entry.total} categorias · ${entry.position}º lugar`}
                </p>
                {!isArchive && (
                  <p className="mt-1.5 text-[10px] uppercase tracking-[0.14em] text-white/30">
                    {entry.targetSubmitted ? "Cédula enviada" : "Cédula não enviada"}
                  </p>
                )}
                {isArchive && entry.note && (
                  <p className="mt-1.5 text-[11px] text-white/35">{entry.note}</p>
                )}
              </div>
              <div className="flex items-baseline gap-4 text-xs">
                {!isArchive && <span className="text-[#10B981]">{entry.hits} acertos</span>}
                {!isArchive && <span className="text-[#EF4444]">{entry.misses} erros</span>}
                <span className="font-display text-xl font-bold tabular-nums text-[#E6C97E]">{entry.points}</span>
              </div>
            </div>

            {isArchive ? (
              <p className="mt-4 text-[11px] text-white/35">
                Pontuação registrada no acervo (antes do site).
              </p>
            ) : entry.revealed ? (
              <details className="group mt-4" open={entry.isCurrent}>
                <summary className="cursor-pointer text-[11px] font-semibold uppercase tracking-[0.16em] text-[#E6C97E]/80 transition hover:text-[#E6C97E]">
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
                      {pick.winnerName && pick.correct === false && (
                        <span className="hidden truncate text-[11px] text-white/30 sm:inline">({pick.winnerName})</span>
                      )}
                    </li>
                  ))}
                </ul>
              </details>
            ) : (
              <VisibilityNote entry={entry} isMe={isMe} />
            )}
          </article>
        );
      })}
    </div>
  );
}
