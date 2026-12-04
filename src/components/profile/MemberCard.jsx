import { Link } from "@tanstack/react-router";
import Avatar from "@/components/shared/Avatar";

function Cell({ label, value }) {
  return (
    <div>
      <p className="font-display text-sm font-bold tabular-nums text-white">{value}</p>
      <p className="mt-0.5 text-[8px] uppercase tracking-[0.14em] text-white/30">{label}</p>
    </div>
  );
}

export default function MemberCard({ member }) {
  return (
    <Link
      to="/participantes/$userId"
      params={{ userId: member.userId }}
      className="group relative block overflow-hidden rounded-2xl border border-white/10 bg-[#0D0F13]/80 p-5 transition hover:border-[#E6C97E]/40 hover:bg-[#0F1116]"
    >
      <span
        className="pointer-events-none absolute inset-x-0 top-0 h-px gold-rule opacity-0 transition group-hover:opacity-100"
        aria-hidden="true"
      />
      <div className="flex items-center gap-3">
        <Avatar name={member.name} src={member.avatar_url} size="lg" />
        <div className="min-w-0">
          <p className="truncate font-display text-base text-white">{member.name}</p>
          <p className="mt-1 flex flex-wrap items-center gap-2 text-[9px] uppercase tracking-[0.16em] text-white/35">
            {member.isMe && <span className="text-[#E6C97E]">você</span>}
            {member.editions ? `${member.editions} ${member.editions === 1 ? "edição" : "edições"}` : "estreante"}
          </p>
        </div>
      </div>

      <div className="mt-4 grid grid-cols-3 gap-2 border-t border-white/[0.06] pt-3">
        <Cell label="atual" value={member.current ? `${member.current.points} pts` : "—"} />
        <Cell label="posição" value={member.current ? `${member.current.position}º` : "—"} />
        <Cell label="total" value={`${member.totalPoints} pts`} />
      </div>
    </Link>
  );
}