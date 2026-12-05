import { Link } from "@tanstack/react-router";
import { ArrowRight, CheckCircle2, Clock3, Lock } from "lucide-react";
import Avatar from "@/components/shared/Avatar";
import { cn } from "@/lib/utils";

function StatusBadge({ member, deadlinePassed }) {
  if (member.submitted) {
    return (
      <span className="inline-flex items-center gap-1 rounded-full border border-[#10B981]/25 bg-[#10B981]/10 px-2 py-0.5 text-[9px] font-semibold uppercase tracking-[0.12em] text-[#6EE7B7]">
        <CheckCircle2 className="h-3 w-3" /> Enviou
      </span>
    );
  }
  if (deadlinePassed) {
    return (
      <span className="inline-flex items-center gap-1 rounded-full border border-[#F59E0B]/25 bg-[#F59E0B]/10 px-2 py-0.5 text-[9px] font-semibold uppercase tracking-[0.12em] text-[#FCD34D]">
        <Lock className="h-3 w-3" /> Não votou
      </span>
    );
  }
  return (
    <span className="inline-flex items-center gap-1 rounded-full border border-white/10 bg-white/[0.03] px-2 py-0.5 text-[9px] font-semibold uppercase tracking-[0.12em] text-white/40">
      <Clock3 className="h-3 w-3" /> Pendente
    </span>
  );
}

export default function BallotBoard({ members = [], viewerSubmitted, deadlinePassed, total, submittedCount }) {
  const canSee = viewerSubmitted || deadlinePassed;
  const preview = members.slice(0, 6);
  const rest = Math.max(0, members.length - preview.length);

  return (
    <section className="rounded-2xl border border-white/10 bg-[#0D0F13]/75 p-5">
      <div className="mb-4 flex items-start justify-between gap-3">
        <div>
          <p className="text-[10px] font-semibold uppercase tracking-[0.24em] text-[#E6C97E]/75">participantes</p>
          <h2 className="mt-1 font-display text-lg font-bold uppercase tracking-wide text-white">Quem já votou</h2>
          <p className="mt-1.5 text-xs leading-relaxed text-white/40">
            {canSee ? "Abra um perfil para ver os palpites." : "Envie seus palpites para ver os dos outros."}
          </p>
        </div>
        <p className="shrink-0 font-display text-lg font-bold tabular-nums text-white">
          {submittedCount}
          <span className="text-white/35">/{total}</span>
        </p>
      </div>

      {members.length === 0 ? (
        <p className="rounded-xl border border-dashed border-white/10 px-4 py-5 text-sm text-white/40">
          Nenhum participante ainda.
        </p>
      ) : (
        <ul className="space-y-2">
          {preview.map((member) => (
            <li key={member.userId}>
              <Link
                to="/participantes/$userId"
                params={{ userId: member.userId }}
                className={cn(
                  "group flex items-center gap-3 rounded-xl border px-3 py-2.5 transition",
                  member.isMe
                    ? "border-[#E6C97E]/30 bg-[#E6C97E]/[0.05]"
                    : "border-white/[0.07] bg-white/[0.02] hover:border-white/15 hover:bg-white/[0.04]",
                )}
              >
                <Avatar name={member.name} src={member.avatar_url} size="sm" />
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-medium text-white">
                    {member.name}
                    {member.isMe && <span className="ml-2 text-[9px] uppercase tracking-[0.14em] text-[#E6C97E]">você</span>}
                  </p>
                </div>
                <StatusBadge member={member} deadlinePassed={deadlinePassed} />
                <ArrowRight className={cn("h-3.5 w-3.5 shrink-0 transition", member.canViewPicks ? "text-[#E6C97E]/70" : "text-white/15")} />
              </Link>
            </li>
          ))}
        </ul>
      )}

      <Link
        to="/participantes"
        className="mt-4 inline-flex min-h-[40px] items-center gap-1.5 text-[11px] font-semibold uppercase tracking-[0.16em] text-white/45 hover:text-[#E6C97E]"
      >
        Ver todos os participantes {rest > 0 ? `(+${rest})` : ""}
        <ArrowRight className="h-3.5 w-3.5" />
      </Link>
    </section>
  );
}
