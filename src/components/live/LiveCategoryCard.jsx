import { Check, X, Clock, Trophy } from "lucide-react";
import GameCover from "@/components/shared/GameCover";
import { cn } from "@/lib/utils";
import { formatTime } from "@/lib/format";

export default function LiveCategoryCard({ category, revealed, isLatest }) {
  const announced = !!category.winner;

  return (
    <article
      className={cn(
        "rounded-2xl border p-4 transition sm:p-5",
        announced ? "border-white/12 bg-[#0D0F13]/85" : "border-white/8 bg-white/[0.02]",
        isLatest && "border-[#10B981]/50 glow-violet",
      )}
    >
      <header className="mb-3 flex items-start justify-between gap-3">
        <div>
          <h3 className="font-display text-base font-bold uppercase tracking-wide text-white sm:text-lg">
            {category.name}
          </h3>
          <p className="mt-1 flex items-center gap-2 text-[10px] uppercase tracking-[0.18em]">
            <span className="text-[#C9A6F0]">{category.points} pts</span>
            {announced ? (
              <span className="inline-flex items-center gap-1 text-[#10B981]">
                <Check className="h-3 w-3" /> anunciado {category.announced_at ? formatTime(category.announced_at) : ""}
              </span>
            ) : (
              <span className="inline-flex items-center gap-1 text-white/35">
                <Clock className="h-3 w-3" /> aguardando resultado
              </span>
            )}
          </p>
        </div>
        {isLatest && (
          <span className="shrink-0 rounded-full bg-[#10B981] px-2.5 py-1 text-[9px] font-bold uppercase tracking-[0.16em] text-[#05110C]">
            Última
          </span>
        )}
      </header>

      {announced ? (
        <div className="flex items-center gap-3">
          <GameCover
            name={category.winner.name}
            imageUrl={category.winner.image_url || ""}
            className="h-16 w-16 shrink-0 rounded-lg border border-[#E6C97E]/40"
          />
          <div className="min-w-0">
            <p className="flex items-center gap-1.5 text-[9px] font-bold uppercase tracking-[0.2em] text-[#E6C97E]">
              <Trophy className="h-3 w-3" /> vencedor oficial
            </p>
            <p className="truncate font-display text-lg font-bold text-white">{category.winner.name}</p>
            {revealed && (
              <p className="mt-0.5 text-[11px] text-white/45">
                {category.hits.length} {category.hits.length === 1 ? "acerto" : "acertos"} ·{" "}
                {category.misses.length} {category.misses.length === 1 ? "erro" : "erros"}
              </p>
            )}
          </div>
        </div>
      ) : (
        <div className="flex flex-wrap gap-1.5">
          {category.nominees.map((nominee) => (
            <span
              key={nominee.id}
              className="rounded-full border border-white/10 bg-white/[0.04] px-2.5 py-1 text-[11px] text-white/55"
            >
              {nominee.name}
            </span>
          ))}
        </div>
      )}

      {announced && revealed && (
        <div className="mt-3 space-y-1.5">
          {category.hits.length > 0 && (
            <div className="flex flex-wrap items-center gap-1.5">
              <Check className="h-3 w-3 text-[#10B981]" />
              {category.hits.map((name) => (
                <span
                  key={name}
                  className="rounded-full border border-[#10B981]/40 bg-[#10B981]/10 px-2 py-0.5 text-[11px] font-medium text-[#6EE7B7]"
                >
                  {name}
                </span>
              ))}
            </div>
          )}
          {category.misses.length > 0 && (
            <div className="flex flex-wrap items-center gap-1.5">
              <X className="h-3 w-3 text-white/25" />
              {category.misses.map((name) => (
                <span
                  key={name}
                  className="rounded-full border border-white/10 bg-white/[0.03] px-2 py-0.5 text-[11px] text-white/35 line-through"
                >
                  {name}
                </span>
              ))}
            </div>
          )}
        </div>
      )}
    </article>
  );
}