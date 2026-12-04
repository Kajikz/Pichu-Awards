import { Crown } from "lucide-react";
import Avatar from "@/components/shared/Avatar";
import { cn } from "@/lib/utils";

const STYLES = [
  "border-[#E6C97E]/50 bg-gradient-to-b from-[#E6C97E]/14 to-transparent",
  "border-[#CBD5E1]/40 bg-gradient-to-b from-[#CBD5E1]/12 to-transparent",
  "border-[#C97B3C]/45 bg-gradient-to-b from-[#C97B3C]/12 to-transparent",
];
const ACCENTS = ["text-[#E6C97E]", "text-[#CBD5E1]", "text-[#E09B60]"];

export default function Podium({ rows = [] }) {
  const top = rows.slice(0, 3);
  if (!top.length) return null;

  return (
    <div className="grid gap-3 sm:grid-cols-3">
      {top.map((row, index) => (
        <div
          key={row.id || row.name}
          className={cn("relative overflow-hidden rounded-2xl border p-5 text-center", STYLES[index])}
        >
          {index === 0 && <div className="absolute inset-x-0 top-0 h-24 spotlight-gold" />}
          <div className="relative">
            <div className="mb-3 flex justify-center">
              <Avatar name={row.name} src={row.avatar_url} size={index === 0 ? "xl" : "lg"} />
            </div>
            <p className={cn("font-display text-xs font-bold uppercase tracking-[0.24em]", ACCENTS[index])}>
              {index + 1}º lugar
            </p>
            <p className="mt-1.5 truncate font-display text-lg font-bold uppercase tracking-wide text-white">
              {row.name}
            </p>
            <p className="mt-2 font-display text-3xl font-bold tabular-nums text-white">{row.points}</p>
            <p className="text-[10px] uppercase tracking-[0.2em] text-white/40">pontos</p>
            <div className="mt-3 flex items-center justify-center gap-3 text-[11px] text-white/55">
              <span className="text-[#10B981]">{row.hits} acertos</span>
              <span className="text-white/20">·</span>
              <span className="text-[#EF4444]">{row.misses} erros</span>
            </div>
            {row.gotyHit && (
              <span className="mt-3 inline-flex items-center gap-1 rounded-full border border-[#E6C97E]/40 bg-[#E6C97E]/10 px-2 py-0.5 text-[9px] font-bold uppercase tracking-[0.16em] text-[#E6C97E]">
                <Crown className="h-2.5 w-2.5" /> acertou o GOTY
              </span>
            )}
          </div>
        </div>
      ))}
    </div>
  );
}