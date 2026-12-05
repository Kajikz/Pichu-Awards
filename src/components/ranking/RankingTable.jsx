import { useState } from "react";
import { Link } from "@tanstack/react-router";
import { Check, ChevronDown, Crown, Minus, X } from "lucide-react";
import Avatar from "@/components/shared/Avatar";
import { cn } from "@/lib/utils";

function PickIcon({ pick }) {
  if (!pick.announced) return <Minus className="h-3.5 w-3.5 text-white/25" />;
  if (pick.correct) return <Check className="h-3.5 w-3.5 text-[#10B981]" />;
  return <X className="h-3.5 w-3.5 text-[#EF4444]" />;
}

export default function RankingTable({ rows = [], meUserId, compact = false }) {
  const [openId, setOpenId] = useState(null);

  return (
    <div className="overflow-hidden rounded-2xl border border-white/10 bg-[#0D0F13]/80">
      <div
        className={cn(
          "grid items-center gap-2 border-b border-white/8 px-4 py-2.5 text-[9px] font-semibold uppercase tracking-[0.18em] text-white/35",
          compact
            ? "grid-cols-[38px_1fr_52px_52px_52px_28px] sm:grid-cols-[46px_1fr_70px_70px_70px_32px]"
            : "grid-cols-[38px_1fr_52px_52px_52px_28px] sm:grid-cols-[46px_1fr_70px_70px_70px_70px_32px]",
        )}
      >
        <span>#</span>
        <span>Participante</span>
        <span className="text-right">Pts</span>
        <span className="text-right">Acertos</span>
        <span className="text-right">Erros</span>
        {!compact && <span className="hidden text-right sm:block">Precisão</span>}
        <span className="text-right"> </span>
      </div>

      <ul className="divide-y divide-white/5">
        {rows.map((row) => {
          const isMe = row.user_id === meUserId;
          const open = openId === row.id;
          const picks = Array.isArray(row.picks) ? row.picks : [];

          return (
            <li key={row.id} className={cn(isMe && "bg-[#00E5FF]/5", row.position === 1 && "bg-[#E6C97E]/5")}>
              <button
                type="button"
                onClick={() => setOpenId(open ? null : row.id)}
                className={cn(
                  "grid w-full items-center gap-2 px-4 py-3 text-left transition hover:bg-white/[0.04]",
                  compact
                    ? "grid-cols-[38px_1fr_52px_52px_52px_28px] sm:grid-cols-[46px_1fr_70px_70px_70px_32px]"
                    : "grid-cols-[38px_1fr_52px_52px_52px_28px] sm:grid-cols-[46px_1fr_70px_70px_70px_70px_32px]",
                )}
                aria-expanded={open}
                aria-label={`Ver palpites de ${row.name}`}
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
                <span className="text-right font-display text-base font-bold tabular-nums text-white">{row.points}</span>
                <span className="text-right text-sm tabular-nums text-[#10B981]">{row.hits}</span>
                <span className="text-right text-sm tabular-nums text-white/40">{row.misses}</span>
                {!compact && (
                  <span className="hidden text-right text-sm tabular-nums text-white/60 sm:block">{row.accuracy}%</span>
                )}
                <span className="flex justify-end text-white/35">
                  <ChevronDown className={cn("h-4 w-4 transition-transform", open && "rotate-180")} />
                </span>
              </button>

              {open && (
                <div className="border-t border-white/[0.06] bg-black/15 px-4 py-3 sm:px-5">
                  <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
                    <p className="text-[10px] font-semibold uppercase tracking-[0.18em] text-white/40">
                      Palpites de {row.name}
                    </p>
                    <Link
                      to="/participantes/$userId"
                      params={{ userId: row.user_id }}
                      className="text-[10px] font-semibold uppercase tracking-[0.14em] text-[#E6C97E]/85 hover:text-[#E6C97E]"
                      onClick={(event) => event.stopPropagation()}
                    >
                      Ver perfil →
                    </Link>
                  </div>

                  {!row.canSeePicks ? (
                    <p className="text-sm text-white/45">
                      Os palpites ficam visíveis depois que você enviar a sua cédula ou quando a votação for encerrada.
                    </p>
                  ) : picks.length === 0 ? (
                    <p className="text-sm text-white/45">Nenhum palpite registrado nesta edição.</p>
                  ) : (
                    <ul className="space-y-1.5">
                      {picks.map((pick) => (
                        <li
                          key={pick.categoryId}
                          className="flex flex-col gap-1 rounded-lg border border-white/[0.06] bg-white/[0.02] px-3 py-2 sm:flex-row sm:items-center sm:gap-3"
                        >
                          <div className="flex min-w-0 items-center gap-2 sm:w-[38%]">
                            <PickIcon pick={pick} />
                            <span className="truncate text-xs text-white/70">{pick.categoryName}</span>
                            <span className="shrink-0 text-[10px] tabular-nums text-white/30">{pick.points} pts</span>
                          </div>
                          <div className="min-w-0 flex-1">
                            <p className="truncate text-sm text-white/85">
                              <span className="text-white/35">Palpite: </span>
                              {pick.nomineeName}
                            </p>
                            {pick.announced && (
                              <p className={cn("truncate text-[11px]", pick.correct ? "text-[#6EE7B7]" : "text-[#FCA5A5]")}>
                                <span className="text-white/35">Vencedor: </span>
                                {pick.winnerName || "—"}
                              </p>
                            )}
                          </div>
                          <span
                            className={cn(
                              "shrink-0 text-[10px] font-semibold uppercase tracking-[0.14em]",
                              !pick.announced ? "text-white/30" : pick.correct ? "text-[#10B981]" : "text-[#EF4444]",
                            )}
                          >
                            {!pick.announced ? "Aguardando" : pick.correct ? `+${pick.points}` : "Errou"}
                          </span>
                        </li>
                      ))}
                    </ul>
                  )}
                </div>
              )}
            </li>
          );
        })}
      </ul>

      {rows.length === 0 && <p className="px-4 py-10 text-center text-sm text-white/40">Nenhum participante ainda.</p>}
    </div>
  );
}