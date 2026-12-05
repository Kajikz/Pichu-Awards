import { Link } from "@tanstack/react-router";
import { CheckCircle2, Clock3, Eye, Lock } from "lucide-react";
import Avatar from "@/components/shared/Avatar";
import { cn } from "@/lib/utils";

function Cell({ label, value }) {
  return (
    <div>
      <p className="font-display text-sm font-bold tabular-nums text-white">{value}</p>
      <p className="mt-0.5 text-[8px] uppercase tracking-[0.14em] text-white/30">{label}</p>
    </div>
  );
}

function Status({ member, deadlinePassed }) {
  if (member.submitted) {
    return (
      <span className="inline-flex items-center gap-1 rounded-full border border-[#10B981]/30 bg-[#10B981]/10 px-2 py-0.5 text-[9px] font-semibold uppercase tracking-[0.14em] text-[#6EE7B7]">
        <CheckCircle2 className="h-3 w-3" /> Enviou
      </span>
    );
  }
  if (deadlinePassed) {
    return (
      <span className="inline-flex items-center gap-1 rounded-full border border-[#F59E0B]/30 bg-[#F59E0B]/10 px-2 py-0.5 text-[9px] font-semibold uppercase tracking-[0.14em] text-[#FCD34D]">
        <Lock className="h-3 w-3" /> Não palpitou
      </span>
    );
  }
  return (
    <span className="inline-flex items-center gap-1 rounded-full border border-white/12 bg-white/[0.04] px-2 py-0.5 text-[9px] font-semibold uppercase tracking-[0.14em] text-white/45">
      <Clock3 className="h-3 w-3" /> Pendente
    </span>
  );
}

export default function MemberCard({ member, deadlinePassed = false }) {
  const canView = member.canViewPicks;

  return (
    <Link
      to="/participantes/$userId"
      params={{ userId: member.userId }}
      className={cn(
        "group relative block overflow-hidden rounded-2xl border bg-[#0D0F13]/80 p-5 transition hover:bg-[#0F1116]",
        member.isMe ? "border-[#E6C97E]/35" : "border-white/10 hover:border-[#E6C97E]/40",
      )}
    >
      <span
        className="pointer-events-none absolute inset-x-0 top-0 h-px gold-rule opacity-0 transition group-hover:opacity-100"
        aria-hidden="true"
      />
      <div className="flex items-start justify-between gap-3">
        <div className="flex min-w-0 items-center gap-3">
          <Avatar name={member.name} src={member.avatar_url} size="lg" />
          <div className="min-w-0">
            <p className="truncate font-display text-base text-white">{member.name}</p>
            <p className="mt-1 flex flex-wrap items-center gap-2 text-[9px] uppercase tracking-[0.16em] text-white/35">
              {member.isMe && <span className="text-[#E6C97E]">você</span>}
              {member.editions ? `${member.editions} ${member.editions === 1 ? "edição" : "edições"}` : "estreante"}
            </p>
          </div>
        </div>
        <Status member={member} deadlinePassed={deadlinePassed} />
      </div>

      <div className="mt-4 grid grid-cols-3 gap-2 border-t border-white/[0.06] pt-3">
        <Cell label="atual" value={member.current ? `${member.current.points} pts` : "—"} />
        <Cell label="posição" value={member.current ? `${member.current.position}º` : "—"} />
        <Cell label="total" value={`${member.totalPoints} pts`} />
      </div>

      <div className="mt-4 flex items-center justify-between border-t border-white/[0.06] pt-3 text-[10px] font-semibold uppercase tracking-[0.16em]">
        <span className={cn("inline-flex items-center gap-1.5", canView ? "text-[#E6C97E]" : "text-white/30")}>
          {canView ? <Eye className="h-3.5 w-3.5" /> : <Lock className="h-3.5 w-3.5" />}
          {canView ? "Ver palpites" : member.submitted ? "Palpites visíveis após enviar" : "Ainda não enviou"}
        </span>
        <span className="text-white/25 transition group-hover:text-[#E6C97E]">Abrir →</span>
      </div>
    </Link>
  );
}
