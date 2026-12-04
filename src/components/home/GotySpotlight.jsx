import { Link } from "@tanstack/react-router";
import { Crown, Check } from "lucide-react";
import GameCover from "@/components/shared/GameCover";
import { cn } from "@/lib/utils";

export default function GotySpotlight({ category, nominees = [], pickedNomineeId, winnerNomineeId, editable }) {
  return (
    <section className="rounded-2xl border border-white/10 bg-[#0D0F13]/80 p-5 sm:p-6">
      <div className="mb-5 flex flex-wrap items-end justify-between gap-3">
        <div>
          <p className="mb-1 flex items-center gap-2 text-[10px] font-semibold uppercase tracking-[0.3em] text-[#E6C97E]">
            <Crown className="h-3.5 w-3.5" /> Destaque principal
          </p>
          <h2 className="font-display text-2xl font-bold uppercase tracking-wide text-white sm:text-3xl">
            {category?.name || "Game of the Year"}
          </h2>
        </div>
        <span className="rounded-full border border-[#E6C97E]/30 bg-[#E6C97E]/10 px-3 py-1 text-[11px] font-bold uppercase tracking-[0.16em] text-[#E6C97E]">
          +{category?.points ?? 5} pts
        </span>
      </div>

      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
        {nominees.slice(0, 6).map((nominee) => {
          const picked = pickedNomineeId === nominee.id;
          const won = winnerNomineeId === nominee.id;
          return (
            <div
              key={nominee.id}
              className={cn(
                "group relative overflow-hidden rounded-xl border transition duration-300",
                won
                  ? "border-[#E6C97E]/70 glow-gold"
                  : picked
                    ? "border-[#00E5FF]/60"
                    : "border-white/10 hover:border-[#E6C97E]/40",
              )}
            >
              <GameCover name={nominee.name} imageUrl={nominee.image_url} className="aspect-square">
                {picked && (
                  <span className="absolute right-2 top-2 flex h-7 w-7 items-center justify-center rounded-full bg-[#00E5FF] text-[#0A0B0F] ring-2 ring-[#0A0B0F]/60">
                    <Check className="h-4 w-4" strokeWidth={3} />
                  </span>
                )}
                {won && (
                  <span className="absolute right-2 top-2 rounded-full bg-[#E6C97E] px-2 py-0.5 text-[9px] font-bold uppercase tracking-widest text-[#0A0B0F]">
                    Vencedor
                  </span>
                )}
                <div className="absolute inset-x-0 bottom-0 p-3">
                  <p className="line-clamp-2 text-sm font-semibold leading-tight text-white">{nominee.name}</p>
                  {nominee.subtitle && (
                    <p className="mt-0.5 truncate text-[11px] text-white/45">{nominee.subtitle}</p>
                  )}
                </div>
              </GameCover>
            </div>
          );
        })}
      </div>

      {editable && (
        <Link
          to="/palpites"
          className="mt-5 inline-flex min-h-[44px] items-center text-xs font-semibold uppercase tracking-[0.2em] text-[#E6C97E] hover:text-[#F3DEA8]"
        >
          Escolher meu vencedor →
        </Link>
      )}
    </section>
  );
}