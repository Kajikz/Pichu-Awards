import { Link } from "@tanstack/react-router";
import { Crown, Target } from "lucide-react";
import Avatar from "@/components/shared/Avatar";
import { cn } from "@/lib/utils";

const MEDALS = [
  "border-[#E6C97E]/45 bg-[#E6C97E]/10 text-[#E6C97E]",
  "border-[#CBD5E1]/35 bg-[#CBD5E1]/10 text-[#CBD5E1]",
  "border-[#C97B3C]/40 bg-[#C97B3C]/10 text-[#E09B60]",
];

export default function LeaderboardRail({ rows = [], revealed = true }) {
  return (
    <aside className="flex flex-col rounded-2xl border border-white/10 bg-[#0D0F13]/75 p-5">
      <div className="mb-4 flex items-center justify-between">
        <div>
          <p className="text-[10px] font-semibold uppercase tracking-[0.24em] text-white/35">bolão</p>
          <h2 className="mt-1 font-display text-lg font-bold uppercase tracking-wide text-white">Classificação</h2>
        </div>
        <Crown className="h-4 w-4 text-[#E6C97E]" />
      </div>

      {rows.length === 0 ? (
        <p className="text-sm leading-relaxed text-white/40">Os pontos aparecem quando os resultados forem lançados.</p>
      ) : (
        <ol className="space-y-2">
          {rows.slice(0, 5).map((row, i) => (
            <li
              key={row.id || row.name}
              className={cn(
                "flex items-center gap-3 rounded-xl border px-3 py-2.5",
                MEDALS[i] || "border-white/[0.07] bg-white/[0.02]",
              )}
            >
              <span className="w-4 text-center font-display text-sm font-bold">{i + 1}</span>
              <Avatar name={row.name} src={row.avatar_url} size="sm" />
              <div className="min-w-0 flex-1">
                <p className="truncate text-sm font-medium text-white">{row.name}</p>
                <p className="text-[11px] text-white/40">
                  {revealed ? `${row.hits ?? 0} acertos` : "palpites em sigilo"}
                </p>
              </div>
              <span className="font-display text-base font-bold tabular-nums text-white">{row.points ?? 0}</span>
            </li>
          ))}
        </ol>
      )}

      <Link
        to="/ranking"
        className="mt-4 inline-flex min-h-[40px] items-center gap-2 text-[11px] font-semibold uppercase tracking-[0.16em] text-[#E6C97E] hover:text-[#F3DEA8]"
      >
        <Target className="h-3.5 w-3.5" /> Ranking completo
      </Link>
    </aside>
  );
}
