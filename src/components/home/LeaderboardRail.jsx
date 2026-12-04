import { Link } from "@tanstack/react-router";
import { Crown, Target } from "lucide-react";
import { cn } from "@/lib/utils";

const MEDALS = [
  "border-[#E6C97E]/45 bg-[#E6C97E]/10 text-[#E6C97E]",
  "border-[#CBD5E1]/35 bg-[#CBD5E1]/10 text-[#CBD5E1]",
  "border-[#C97B3C]/40 bg-[#C97B3C]/10 text-[#E09B60]",
];

function Avatar({ name }) {
  const initials = (name || "?")
    .split(" ")
    .filter(Boolean)
    .slice(0, 2)
    .map((w) => w[0])
    .join("")
    .toUpperCase();
  return (
    <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-white/15 bg-white/[0.06] text-xs font-bold text-white/80">
      {initials}
    </span>
  );
}

export default function LeaderboardRail({ rows = [], revealed = true }) {
  return (
    <aside className="flex h-full flex-col rounded-2xl border border-white/10 bg-[#0D0F13]/80 p-5">
      <div className="mb-4 flex items-center justify-between">
        <h2 className="font-display text-lg font-bold uppercase tracking-wide text-white">Classificação</h2>
        <Crown className="h-4 w-4 text-[#E6C97E]" />
      </div>

      {rows.length === 0 && (
        <p className="text-sm text-white/45">Ninguém pontuou ainda. Os pontos aparecem assim que os resultados forem lançados.</p>
      )}

      <ol className="space-y-2">
        {rows.slice(0, 5).map((row, i) => (
          <li
            key={row.id || row.name}
            className={cn(
              "flex items-center gap-3 rounded-xl border px-3 py-2.5 transition hover:bg-white/[0.05]",
              MEDALS[i] || "border-white/10 bg-white/[0.02]",
            )}
          >
            <span className="w-5 text-center font-display text-sm font-bold">{i + 1}</span>
            <Avatar name={row.name} />
            <div className="min-w-0 flex-1">
              <p className="truncate text-sm font-semibold text-white">{row.name}</p>
              <p className="text-[11px] text-white/45">
                {revealed ? `${row.hits ?? 0} acertos · ${row.misses ?? 0} erros` : "palpites em sigilo"}
              </p>
            </div>
            <span className="font-display text-base font-bold tabular-nums text-white">{row.points ?? 0}</span>
          </li>
        ))}
      </ol>

      <Link
        to="/ranking"
        className="mt-auto inline-flex min-h-[44px] items-center gap-2 pt-4 text-xs font-semibold uppercase tracking-[0.2em] text-[#E6C97E] hover:text-[#F3DEA8]"
      >
        <Target className="h-3.5 w-3.5" /> Ranking completo
      </Link>
    </aside>
  );
}