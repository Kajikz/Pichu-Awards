import { useState } from "react";
import { Sparkles, ChevronRight, ChevronLeft, X } from "lucide-react";
import AwardCard from "@/components/awards/AwardCard";
import { cn } from "@/lib/utils";

const ORDER = [
  "atirador_elite",
  "profeta",
  "apostador",
  "rei_goty",
  "desastre_ano",
  "palhaco_ano",
  "lixeira_ouro",
  "bola_cristal_quebrada",
  "cemiterio_palpites",
  "maria_vai_com_as_outras",
  "perdido_no_evento",
  "critico_cinema",
  "coracao_partido",
  "lanterninha",
  "medalha_bronze",
  "vice_campeao",
  "grande_campeao",
];

export default function AwardsCeremony({ awards = [], editionName = "" }) {
  const ordered = ORDER.map((k) => awards.find((a) => a.key === k)).filter(Boolean).filter((a) => a.enabled && a.available !== false);
  const withWinners = ordered.filter((a) => (a.winners || []).length > 0);
  const [open, setOpen] = useState(false);
  const [index, setIndex] = useState(0);

  if (withWinners.length === 0) {
    return (
      <section className="rounded-2xl border border-white/10 bg-[#0D0F13]/80 p-6">
        <p className="flex items-center gap-2 text-[10px] font-bold uppercase tracking-[0.24em] text-[#E6C97E]/80">
          <Sparkles className="h-4 w-4" /> Premiações da edição
        </p>
        <p className="mt-3 text-sm text-white/45">Nenhuma premiação concedida ainda. Quando houver resultados suficientes, elas aparecem aqui automaticamente.</p>
      </section>
    );
  }

  const current = withWinners[Math.max(0, Math.min(index, withWinners.length - 1))];

  return (
    <section className="rounded-2xl border border-[#E6C97E]/20 bg-[#0D0F13]/80 p-5 sm:p-6">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <p className="flex items-center gap-2 text-[10px] font-bold uppercase tracking-[0.24em] text-[#E6C97E]/80">
            <Sparkles className="h-4 w-4" /> Premiações especiais
          </p>
          <h2 className="mt-2 font-display text-xl font-bold uppercase tracking-wide text-white">Cerimônia do bolão</h2>
          <p className="mt-1 text-sm text-white/45">{withWinners.length} prêmio(s) concedido(s) em {editionName || "esta edição"}.</p>
        </div>
        <button
          type="button"
          onClick={() => { setIndex(0); setOpen(true); }}
          className="rounded-full border border-[#E6C97E]/35 bg-[#E6C97E]/10 px-4 py-2 text-[10px] font-bold uppercase tracking-[0.16em] text-[#E6C97E] hover:bg-[#E6C97E]/15"
        >
          Rever cerimônia
        </button>
      </div>

      <div className="mt-5 grid gap-3 md:grid-cols-2">
        {ordered.map((award) => (
          <AwardCard key={award.key} award={award} />
        ))}
      </div>

      {open && current && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm">
          <div className="w-full max-w-2xl rounded-3xl border border-[#E6C97E]/25 bg-[#0B0C10] p-6 shadow-2xl">
            <div className="flex items-start justify-between gap-3">
              <div>
                <p className="text-[10px] font-bold uppercase tracking-[0.3em] text-[#E6C97E]/75">Cerimônia de premiação</p>
                <p className="mt-1 text-sm text-white/45">{index + 1} de {withWinners.length}</p>
              </div>
              <button type="button" onClick={() => setOpen(false)} className="rounded-full border border-white/10 p-2 text-white/50 hover:text-white">
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="mt-6">
              <AwardCard award={current} />
            </div>

            <div className="mt-6 flex items-center justify-between gap-3">
              <button
                type="button"
                onClick={() => setIndex((i) => Math.max(0, i - 1))}
                disabled={index === 0}
                className="inline-flex items-center gap-2 rounded-full border border-white/10 px-4 py-2 text-[10px] font-semibold uppercase tracking-[0.14em] text-white/70 disabled:opacity-35"
              >
                <ChevronLeft className="h-4 w-4" /> Anterior
              </button>
              <div className="flex gap-1.5">
                {withWinners.map((_, i) => (
                  <button key={i} type="button" onClick={() => setIndex(i)} className={cn("h-1.5 w-5 rounded-full", i === index ? "bg-[#E6C97E]" : "bg-white/15")} aria-label={`Ir para prêmio ${i + 1}`} />
                ))}
              </div>
              <button
                type="button"
                onClick={() => setIndex((i) => Math.min(withWinners.length - 1, i + 1))}
                disabled={index >= withWinners.length - 1}
                className="inline-flex items-center gap-2 rounded-full border border-[#E6C97E]/30 bg-[#E6C97E]/10 px-4 py-2 text-[10px] font-semibold uppercase tracking-[0.14em] text-[#E6C97E] disabled:opacity-35"
              >
                Próximo <ChevronRight className="h-4 w-4" />
              </button>
            </div>
          </div>
        </div>
      )}
    </section>
  );
}
