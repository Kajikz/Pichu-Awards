import { AWARD_ICONS, TONE } from "@/components/awards/award-icons";
import Avatar from "@/components/shared/Avatar";
import { Lock } from "lucide-react";
import { cn } from "@/lib/utils";

export default function AwardCard({ award, compact = false }) {
  const Icon = AWARD_ICONS[award.icon] || AWARD_ICONS.trophy;
  const tone = TONE[award.tone] || TONE.gold;
  const winners = award.winners || [];
  const hasWinner = winners.length > 0;
  const locked = !!award.hidden && !hasWinner;

  return (
    <article className={cn("rounded-2xl border bg-[#0D0F13]/80 p-4", tone.ring, tone.glow, !award.enabled && "opacity-50")}>
      <div className="flex items-start gap-3">
        <div className={cn("grid h-10 w-10 shrink-0 place-items-center rounded-xl border", tone.ring, tone.bg, tone.text)}>
          <Icon className="h-5 w-5" />
        </div>
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-2">
            <h3 className="font-display text-sm font-bold uppercase tracking-wide text-white">{award.name}</h3>
            {!award.enabled && <span className="text-[9px] uppercase tracking-[0.14em] text-white/35">(desativada)</span>}
            {award.available === false && <span className="text-[9px] uppercase tracking-[0.14em] text-white/35">(sem dados)</span>}
          </div>
          {!compact && <p className="mt-1 text-xs leading-relaxed text-white/45">{award.description}</p>}
          <p className="mt-1 text-[10px] leading-relaxed text-white/30">{award.criterion}</p>
        </div>
      </div>

      <div className="mt-3 border-t border-white/[0.06] pt-3">
        {locked ? (
          <div className="flex items-center gap-2 rounded-xl border border-dashed border-[#E6C97E]/20 bg-[#E6C97E]/[0.04] px-3 py-2.5 text-[#E6C97E]/70">
            <Lock className="h-3.5 w-3.5 shrink-0" />
            <p className="text-[11px] font-medium leading-relaxed">
              Envelope lacrado — o premiado é revelado quando a edição for encerrada.
            </p>
          </div>
        ) : hasWinner ? (
          <div className="flex flex-wrap gap-2">
            {winners.map((w) => (
              <div key={`${award.key}-${w.user_id}`} className="inline-flex items-center gap-2 rounded-full border border-white/10 bg-white/[0.03] px-2.5 py-1.5">
                <Avatar name={w.name} src={w.avatar_url} size="sm" className="h-6 w-6 text-[9px]" />
                <span className="text-xs font-medium text-white/85">{w.name}</span>
                {w.note ? <span className="text-[10px] text-white/35">· {w.note}</span> : null}
              </div>
            ))}
          </div>
        ) : (
          <p className="text-[11px] text-white/30">
            {award.available === false ? "Sem dados suficientes nesta edição." : "Nenhum vencedor (ainda)."}
          </p>
        )}
      </div>
    </article>
  );
}
