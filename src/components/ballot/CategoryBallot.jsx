import { Check } from "lucide-react";
import GameCover from "@/components/shared/GameCover";
import { cn } from "@/lib/utils";

export default function CategoryBallot({ index, category, canEdit, onPick, revealed, picked }) {
  const selected = picked ?? category.myNomineeId ?? null;
  const winner = revealed ? category.winnerNomineeId : null;

  return (
    <section
      id={`categoria-${category.id}`}
      className="scroll-mt-24 rounded-2xl border border-white/10 bg-[#0D0F13]/80 p-4 sm:p-5"
    >
      <header className="mb-4 flex flex-wrap items-start justify-between gap-3">
        <div className="flex items-start gap-3">
          <span className="mt-0.5 font-mono text-xs text-white/30">{String(index + 1).padStart(2, "0")}</span>
          <div>
            <h3 className="font-display text-base font-bold uppercase tracking-wide text-white sm:text-lg">
              {category.name}
            </h3>
            {category.description && <p className="mt-1 max-w-xl text-xs text-white/45">{category.description}</p>}
          </div>
        </div>
        <div className="flex items-center gap-2">
          <span className="rounded-full border border-[#7928CA]/40 bg-[#7928CA]/15 px-2.5 py-1 text-[10px] font-bold uppercase tracking-[0.14em] text-[#C9A6F0]">
            {category.points} {category.points === 1 ? "pt" : "pts"}
          </span>
          {selected && (
            <span className="inline-flex items-center gap-1 rounded-full border border-[#00E5FF]/40 bg-[#00E5FF]/10 px-2.5 py-1 text-[10px] font-bold uppercase tracking-[0.14em] text-[#00E5FF]">
              <Check className="h-3 w-3" /> Escolhido
            </span>
          )}
        </div>
      </header>

      <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-3 lg:grid-cols-4">
        {category.nominees.map((nominee) => {
          const isPicked = selected === nominee.id;
          const isWinner = winner === nominee.id;
          return (
            <button
              key={nominee.id}
              type="button"
              disabled={!canEdit}
              onClick={() => onPick(nominee.id)}
              className={cn(
                "group relative overflow-hidden rounded-xl border text-left transition duration-200",
                isWinner
                  ? "border-[#E6C97E]/70"
                  : isPicked
                    ? "border-[#00E5FF]/70"
                    : "border-white/10 hover:border-white/30",
                !canEdit && "cursor-default opacity-90",
                canEdit && !isPicked && "hover:-translate-y-0.5",
              )}
            >
              <GameCover name={nominee.name} imageUrl={nominee.image_url} className="aspect-square">
                {isPicked && (
                  <span className="absolute right-2 top-2 flex h-6 w-6 items-center justify-center rounded-full bg-[#00E5FF] text-[#0A0B0F] ring-2 ring-[#0A0B0F]/50">
                    <Check className="h-3.5 w-3.5" strokeWidth={3} />
                  </span>
                )}
                {isWinner && (
                  <span className="absolute left-2 top-2 rounded-full bg-[#E6C97E] px-1.5 py-0.5 text-[9px] font-bold uppercase tracking-wider text-[#0A0B0F]">
                    Vencedor
                  </span>
                )}
                <div className="absolute inset-x-0 bottom-0 p-2.5">
                  <p className="line-clamp-2 text-xs font-semibold leading-tight text-white sm:text-sm">{nominee.name}</p>
                  {nominee.subtitle && <p className="mt-0.5 truncate text-[10px] text-white/40">{nominee.subtitle}</p>}
                </div>
              </GameCover>
            </button>
          );
        })}
      </div>

      {revealed && winner && selected && selected !== winner && (
        <p className="mt-3 text-[11px] font-semibold uppercase tracking-[0.14em] text-[#EF4444]">
          Seu palpite não foi o vencedor
        </p>
      )}
      {revealed && winner && selected === winner && (
        <p className="mt-3 text-[11px] font-semibold uppercase tracking-[0.14em] text-[#10B981]">
          Você acertou esta categoria
        </p>
      )}
    </section>
  );
}