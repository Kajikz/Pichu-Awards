import { CheckCircle2, Clock, Lock, Send } from "lucide-react";
import { formatDateTime } from "@/lib/format";

export default function BallotStatusBar({ selected, total, canEdit, submitted, deadline, phase, onSubmit, submitting }) {
  const percent = total ? Math.round((selected / total) * 100) : 0;
  const complete = total > 0 && selected === total;

  return (
    <div className="sticky top-16 z-30 -mx-4 mb-6 border-y border-white/10 bg-[#090A0C]/92 px-4 py-3 backdrop-blur-xl sm:-mx-6 sm:px-6">
      <div className="mx-auto flex max-w-6xl flex-wrap items-center gap-3">
        <div className="flex min-w-0 flex-1 items-center gap-3">
          <div className="h-1.5 w-full max-w-xs overflow-hidden rounded-full bg-white/10">
            <div
              className="h-full rounded-full bg-gradient-to-r from-[#7928CA] via-[#E6C97E] to-[#00E5FF] transition-all duration-500"
              style={{ width: `${percent}%` }}
            />
          </div>
          <span className="whitespace-nowrap font-display text-sm font-bold tabular-nums text-white">
            {selected} / {total}
          </span>
        </div>

        <p className="flex items-center gap-1.5 text-[11px] uppercase tracking-[0.16em] text-white/45">
          {submitted ? (
            <>
              <CheckCircle2 className="h-3.5 w-3.5 text-[#10B981]" /> Votação enviada
            </>
          ) : canEdit ? (
            <>
              <Clock className="h-3.5 w-3.5 text-[#00E5FF]" />{" "}
              {deadline ? <>Prazo: {formatDateTime(deadline)}</> : "Votação aberta (sem prazo definido)"}
            </>
          ) : (
            <>
              <Lock className="h-3.5 w-3.5 text-[#F59E0B]" />{" "}
              {phase === "draft"
                ? "Votação ainda não abriu"
                : phase === "voting"
                  ? "Somente leitura"
                  : "Palpites encerrados pelo admin"}
            </>
          )}
        </p>

        {onSubmit && canEdit && !submitted && (
          <button
            type="button"
            onClick={onSubmit}
            disabled={!complete || submitting}
            title={complete ? "Enviar votação" : "Escolha um indicado em todas as categorias"}
            className="inline-flex min-h-[40px] items-center gap-2 rounded-full bg-[#E6C97E] px-4 text-[10px] font-bold uppercase tracking-[0.16em] text-[#0A0B0F] transition hover:bg-[#F3DEA8] disabled:cursor-not-allowed disabled:opacity-35"
          >
            <Send className="h-3.5 w-3.5" /> {submitting ? "Enviando..." : "Encerrar e enviar"}
          </button>
        )}
      </div>
    </div>
  );
}
