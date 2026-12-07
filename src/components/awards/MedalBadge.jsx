import { AWARD_ICONS, RARITY } from "@/components/awards/award-icons";
import { cn } from "@/lib/utils";

export default function MedalBadge({ medal, showEdition = false, size = "md" }) {
  const Icon = AWARD_ICONS[medal.icon] || AWARD_ICONS.trophy;
  const rarity = RARITY[medal.rarity] || RARITY.bronze;
  const unlocked = !!medal.unlocked || (medal.count || 0) > 0 || (medal.winners || []).length > 0;
  const count = medal.count || (medal.winners || []).length || 0;

  return (
    <div
      className={cn(
        "relative rounded-2xl border p-3 transition",
        rarity.ring,
        unlocked ? rarity.bg : "bg-white/[0.015] opacity-45 grayscale",
        medal.rarity === "legendary" && unlocked && "shadow-[0_0_40px_rgba(230,201,126,0.18)]",
      )}
      title={medal.unlock || medal.description}
    >
      <div className="flex items-start gap-3">
        <div className={cn("grid shrink-0 place-items-center rounded-xl border", rarity.ring, unlocked ? rarity.bg : "bg-white/[0.03]", rarity.text, size === "sm" ? "h-9 w-9" : "h-11 w-11")}>
          <Icon className={size === "sm" ? "h-4 w-4" : "h-5 w-5"} />
        </div>
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-1.5">
            <p className={cn("font-display font-bold uppercase tracking-wide text-white", size === "sm" ? "text-[11px]" : "text-xs")}>{medal.name}</p>
            {count > 1 && <span className={cn("rounded-full px-1.5 py-0.5 text-[9px] font-bold", rarity.bg, rarity.text)}>x{count}</span>}
          </div>
          <p className={cn("mt-0.5 text-[9px] font-semibold uppercase tracking-[0.14em]", rarity.text)}>{rarity.label}</p>
          <p className="mt-1 text-[10px] leading-relaxed text-white/40">{medal.description}</p>
          {showEdition && medal.latestEdition && <p className="mt-1 text-[9px] text-white/30">Última: {medal.latestEdition}</p>}
          {showEdition && medal.editionName && !medal.latestEdition && <p className="mt-1 text-[9px] text-white/30">{medal.editionName}</p>}
          {!unlocked && (
            <p className="mt-1 text-[9px] text-white/25">
              {medal.hidden ? "Lacrada — revelada no encerramento" : "Bloqueada"}
            </p>
          )}
        </div>
      </div>
    </div>
  );
}
