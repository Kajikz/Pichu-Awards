import { Link } from "@tanstack/react-router";
import { Crown, Check } from "lucide-react";
import GameCover from "@/components/shared/GameCover";
import { cn } from "@/lib/utils";

export default function GotySpotlight({ category, nominees = [], pickedNomineeId, winnerNomineeId, editable }) {
  return (
    <section className="rounded-2xl border border-white/10 bg-[#0D0F13]/75 p-5 sm:p-6">
      <div className="mb-4 flex flex-wrap items-end justify-between gap-3">
        <div>
          <p className="mb-1 flex items-center gap-2 text-[10px] font-semibold uppercase tracking-[0.26em] text-[#E6C97E]/85">
            <Crown className="h-3.5 w-3.5" /> Destaque
          </p>
          <h2 className="font-display text-xl font-bold uppercase tracking-wide text-white sm:text-2xl">
            {category?.name || "Game of the Year"}
          </h2>
        </div>
        <div className="flex items-center gap-3">
          <span className="rounded-full border border-[#E6C97E]/25 bg-[#E6C97E]/[0.08] px-3 py-1 text-[10px] font-bold uppercase tracking-[0.14em] text-[#E6C97E]">
            +{category?.points ?? 5} pts
          </span>
          {editable && (
            <Link
              to="/palpites"
              className="text-[11px] font-semibold uppercase tracking-[0.16em] text-white/45 hover:text-[#E6C97E]"
            >
              Votar →
            </Link>
          )}
        </div>
      </div>

      <div className="grid grid-cols-3 gap-2.5 sm:gap-3 lg:grid-cols-6">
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
                    ? "border-[#00E5FF]/55"
                    : "border-white/10 hover:border-[#E6C97E]/35",
              )}
            >
              <GameCover name={nominee.name} imageUrl={nominee.image_url} className="aspect-[4/5] sm:aspect-square">
                {picked && !won && (
                  <span className="absolute right-2 top-2 flex h-6 w-6 items-center justify-center rounded-full bg-[#00E5FF] text-[#0A0B0F] ring-2 ring-[#0A0B0F]/60">
                    <Check className="h-3.5 w-3.5" strokeWidth={3} />
                  </span>
                )}
                {won && (
                  <span className="absolute right-2 top-2 rounded-full bg-[#E6C97E] px-2 py-0.5 text-[9px] font-bold uppercase tracking-widest text-[#0A0B0F]">
                    Vencedor
                  </span>
                )}
                <div className="absolute inset-x-0 bottom-0 p-2.5 sm:p-3">
                  <p className="line-clamp-2 text-xs font-semibold leading-tight text-white sm:text-sm">{nominee.name}</p>
                </div>
              </GameCover>
            </div>
          );
        })}
      </div>
    </section>
  );
}
