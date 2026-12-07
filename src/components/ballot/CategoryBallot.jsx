import { Check, Heart } from "lucide-react";
import GameCover from "@/components/shared/GameCover";
import Avatar from "@/components/shared/Avatar";
import { cn } from "@/lib/utils";

function VoterAvatars({ votes = [] }) {
  if (!votes.length) return null;
  const shown = votes.slice(0, 6);
  const rest = votes.length - shown.length;
  return (
    <div className="flex items-center gap-1 border-t border-white/[0.06] bg-white/[0.02] px-2.5 py-2">
      <div className="flex min-w-0 flex-1 flex-wrap items-center gap-1">
        {shown.map((vote) => (
          <Avatar
            key={vote.userId}
            name={vote.name}
            src={vote.avatar_url}
            title={vote.isMe ? `${vote.name} (você)` : vote.name}
            size="sm"
            className={cn(
              "h-6 w-6 text-[9px] ring-1 ring-[#0D0F13]",
              vote.isMe && "border-[#00E5FF]/70 shadow-[0_0_0_1px_rgba(0,229,255,0.35)]",
            )}
          />
        ))}
        {rest > 0 && <span className="pl-0.5 text-[10px] text-white/35">+{rest}</span>}
      </div>
      <span className="shrink-0 text-[10px] tabular-nums text-white/30">{votes.length}</span>
    </div>
  );
}

export default function CategoryBallot({ index, category, canEdit, onPick, onFavorite, revealed, picked, isFavorite }) {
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
              <Check className="h-3 w-3" /> Seu voto
            </span>
          )}
          {selected && (
            <button
              type="button"
              onClick={onFavorite}
              disabled={!canEdit}
              className={cn(
                "inline-flex items-center gap-1 rounded-full border px-2.5 py-1 text-[10px] font-bold uppercase tracking-[0.14em] transition",
                isFavorite
                  ? "border-[#F472B6]/50 bg-[#F472B6]/15 text-[#F9A8D4]"
                  : "border-white/12 bg-white/[0.03] text-white/40 hover:text-white/70",
                !canEdit && "cursor-default opacity-70",
              )}
              title="Marcar este palpite como seu favorito do coração (usado na premiação Coração Partido)"
            >
              <Heart className={cn("h-3 w-3", isFavorite && "fill-current")} />
              {isFavorite ? "Favorito" : "Marcar favorito"}
            </button>
          )}
        </div>
      </header>

      <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-3 lg:grid-cols-4">
        {category.nominees.map((nominee) => {
          const isPicked = selected === nominee.id;
          const isWinner = winner === nominee.id;
          const votes = Array.isArray(nominee.votes) ? nominee.votes : [];
          return (
            <button
              key={nominee.id}
              type="button"
              disabled={!canEdit}
              onClick={() => onPick(nominee.id)}
              className={cn(
                "group relative flex flex-col overflow-hidden rounded-xl border text-left transition duration-200",
                isWinner
                  ? "border-[#E6C97E]/70"
                  : isPicked
                    ? "border-[#00E5FF]/70 ring-1 ring-[#00E5FF]/20"
                    : "border-white/10 hover:border-white/30",
                !canEdit && "cursor-default",
                canEdit && !isPicked && "hover:-translate-y-0.5",
              )}
            >
              <GameCover name={nominee.name} imageUrl={nominee.image_url} className="aspect-square w-full">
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
              <VoterAvatars votes={votes} />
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