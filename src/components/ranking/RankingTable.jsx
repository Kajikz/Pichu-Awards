import { Link } from "@tanstack/react-router";
import { Crown } from "lucide-react";
import Avatar from "@/components/shared/Avatar";
import { cn } from "@/lib/utils";

export default function RankingTable({ rows = [], meUserId, compact = false }) {
  return (
    <div className="overflow-hidden rounded-2xl border border-white/10 bg-[#0D0F13]/80">
      <div className="grid grid-cols-[38px_1fr_58px_58px_58px] items-center gap-2 border-b border-white/8 px-4 py-2.5 text-[9px] font-semibold uppercase tracking-[0.18em] text-white/35 sm:grid-cols-[46px_1fr_70px_70px_70px_70px]">
        <span>#</span>
        <span>Participante</span>
        <span className="text-right">Pts</span>
        <span className="text-right">Acertos</span>
        <span className="text-right">Erros</span>
        {!compact && <span className="hidden text-right sm:block">Precisão</span>}
      </div>

      <ul className="divide-y divide-white/5">
        {rows.map((row) => {
          const isMe = row.user_id === meUserId;
          return (
            <li key={row.id}>
              <Link
                to="/participantes/$userId"
                params={{ userId: row.user_id }}
                className={cn(
                  "grid grid-cols-[38px_1fr_58px_58px_58px] items-center gap-2 px-4 py-3 transition hover:bg-white/[0.04] sm:grid-cols-[46px_1fr_70px_70px_70px_70px]",
                  isMe && "bg-[#00E5FF]/5",
                  row.position === 1 && "bg-[#E6C97E]/5",
                )}
              >
                <span
                  className={cn(
                    "font-display text-sm font-bold tabular-nums",
                    row.position === 1
                      ? "text-[#E6C97E]"
                      : row.position === 2
                        ? "text-[#CBD5E1]"
                        : row.position === 3
                          ? "text-[#E09B60]"
                          : "text-white/35",
                  )}
                >
                  {row.position}
                </span>
                <div className="flex min-w-0 items-center gap-2.5">
                  <Avatar name={row.name} src={row.avatar_url} size="sm" />
                  <div className="min-w-0">
                    <p className="truncate text-sm font-semibold text-white">
                      {row.name}
                      {isMe && <span className="ml-2 text-[10px] uppercase tracking-widest text-[#00E5FF]">você</span>}
                    </p>
                    <p className="flex items-center gap-1 text-[10px] uppercase tracking-[0.14em] text-white/35">
                      {row.blocked && <span className="text-[#EF4444]">bloqueado</span>}
                      {row.gotyHit && (
                        <span className="inline-flex items-center gap-0.5 text-[#E6C97E]">
                          <Crown className="h-2.5 w-2.5" /> goty
                        </span>
                      )}
                    </p>
                  </div>
                </div>
                <span className="text-right font-display text-base font-bold tabular-nums text-white">
                  {row.points}
                </span>
                <span className="text-right text-sm tabular-nums text-[#10B981]">{row.hits}</span>
                <span className="text-right text-sm tabular-nums text-white/40">{row.misses}</span>
                {!compact && (
                  <span className="hidden text-right text-sm tabular-nums text-white/60 sm:block">
                    {row.accuracy}%
                  </span>
                )}
              </Link>
            </li>
          );
        })}
      </ul>

      {rows.length === 0 && <p className="px-4 py-10 text-center text-sm text-white/40">Nenhum participante ainda.</p>}
    </div>
  );
}