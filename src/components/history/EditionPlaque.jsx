import { Link } from "@tanstack/react-router";
import { ArrowUpRight, Crown } from "lucide-react";
import { PHASE_LABELS } from "@/lib/scoring";
import { formatShortDate } from "@/lib/format";

export default function EditionPlaque({ edition }) {
  return (
    <Link
      to="/resultado"
      search={{ edicao: edition.id }}
      className="frame-gold group relative block overflow-hidden rounded-sm border border-white/[0.07] bg-[#0B0C10] p-5 transition hover:border-[#E6C97E]/30 sm:p-6"
    >
      <span className="absolute inset-x-0 top-0 h-px gold-rule opacity-0 transition group-hover:opacity-100" />

      <div className="flex flex-wrap items-start gap-5">
        <div className="flex w-[70px] shrink-0 flex-col items-center border-r border-white/[0.07] pr-4">
          <span className="font-display text-[26px] leading-none text-[#E6C97E]">{edition.year}</span>
          <span className="mt-2 text-[8px] uppercase tracking-[0.26em] text-white/25">
            {edition.is_current ? "em cartaz" : "acervo"}
          </span>
        </div>

        <div className="min-w-0 flex-1">
          <p className="font-display text-xl leading-tight text-white sm:text-[26px]">{edition.name}</p>
          {edition.tagline && <p className="mt-1 font-display text-sm italic text-white/35">“{edition.tagline}”</p>}
          <p className="mt-3 flex flex-wrap gap-x-4 gap-y-1 text-[9px] uppercase tracking-[0.22em] text-white/30">
            <span>{PHASE_LABELS[edition.phase]}</span>
            <span>{formatShortDate(edition.event_datetime)}</span>
            <span>{edition.participants} participantes</span>
            <span>
              {edition.announced}/{edition.total} categorias
            </span>
          </p>
        </div>

        {edition.champion ? (
          <div className="flex items-center gap-3 rounded-sm border border-[#E6C97E]/25 bg-[#E6C97E]/[0.06] px-3.5 py-2.5">
            <Crown className="h-4 w-4 text-[#E6C97E]" />
            <div>
              <p className="text-[8px] uppercase tracking-[0.26em] text-white/35">campeão</p>
              <p className="font-display text-sm leading-tight text-white">{edition.champion.name}</p>
            </div>
            <span className="ml-1 font-display text-xl leading-none text-[#E6C97E]">{edition.champion.points}</span>
          </div>
        ) : (
          <span className="rounded-sm border border-white/[0.08] px-3 py-1.5 text-[9px] uppercase tracking-[0.2em] text-white/30">
            sem campeão definido
          </span>
        )}
      </div>

      <span className="mt-4 inline-flex items-center gap-1.5 text-[10px] font-medium uppercase tracking-[0.22em] text-[#E6C97E]/70 transition group-hover:text-[#E6C97E]">
        Abrir cerimônia <ArrowUpRight className="h-3 w-3" />
      </span>
    </Link>
  );
}