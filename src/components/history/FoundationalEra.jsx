import { Crown } from "lucide-react";

export default function FoundationalEra({ sessions = [] }) {
  if (!sessions.length) {
    return (
      <div className="frame-gold rounded-sm border border-white/[0.06] bg-[#0A0B0E] p-6">
        <p className="text-[9px] uppercase tracking-[0.28em] text-white/25">acervo em branco</p>
        <p className="mt-2 max-w-2xl text-[11px] leading-relaxed text-white/30">
          As sessões anteriores ao site ainda não foram catalogadas. No painel do administrador, aba Acervo, registre o
          campeão e a pontuação final de cada amigo — a sessão ganha sua placa aqui.
        </p>
      </div>
    );
  }

  return (
    <div className="grid gap-3 sm:grid-cols-2">
      {sessions.map((session) => (
        <article key={session.id} className="frame-gold rounded-sm border border-white/[0.07] bg-[#0A0B0E] p-5">
          <div className="flex items-start justify-between gap-3 border-b border-white/[0.06] pb-3">
            <div className="min-w-0">
              <p className="text-[9px] uppercase tracking-[0.26em] text-[#E6C97E]/70">{session.year}</p>
              <h3 className="mt-1 font-display text-lg leading-tight text-white">{session.name}</h3>
              {session.tagline && <p className="mt-1 font-display text-xs italic text-white/35">“{session.tagline}”</p>}
            </div>
            {session.champion && (
              <div className="flex shrink-0 items-center gap-2 rounded-sm border border-[#E6C97E]/25 bg-[#E6C97E]/[0.06] px-2.5 py-1.5">
                <Crown className="h-3.5 w-3.5 text-[#E6C97E]" />
                <div>
                  <p className="text-[7px] uppercase tracking-[0.24em] text-white/35">campeão</p>
                  <p className="font-display text-xs leading-tight text-white">{session.champion.name}</p>
                </div>
              </div>
            )}
          </div>

          {session.standings.length ? (
            <ol className="mt-3 space-y-1">
              {session.standings.map((row, index) => (
                <li
                  key={row.id}
                  className={`flex items-center gap-3 rounded-sm px-2 py-1.5 ${
                    index === 0 ? "bg-[#E6C97E]/[0.07]" : ""
                  }`}
                >
                  <span className="w-4 text-center font-display text-[11px] text-white/25">{index + 1}</span>
                  <span className={`flex-1 truncate text-xs ${index === 0 ? "text-white" : "text-white/60"}`}>
                    {row.name}
                  </span>
                  <span
                    className={`font-display text-sm ${index === 0 ? "text-[#E6C97E]" : "text-white/40"}`}
                  >
                    {row.points}
                  </span>
                </li>
              ))}
            </ol>
          ) : (
            <p className="mt-3 text-[11px] text-white/30">Pontuação ainda não registrada.</p>
          )}

          {session.note && <p className="mt-3 text-[10px] leading-relaxed text-white/25">{session.note}</p>}
        </article>
      ))}
    </div>
  );
}