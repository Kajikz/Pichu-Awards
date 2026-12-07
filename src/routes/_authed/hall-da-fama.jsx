import { createFileRoute, Link } from "@tanstack/react-router";
import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { Sparkles, Trophy, Lock } from "lucide-react";
import { getHallOfFame } from "@/lib/awards-fns";
import { STATUS_LABELS } from "@/lib/scoring";
import PageLoading from "@/components/shared/PageLoading";
import EmptyState from "@/components/shared/EmptyState";
import AwardCard from "@/components/awards/AwardCard";
import MedalBadge from "@/components/awards/MedalBadge";
import Avatar from "@/components/shared/Avatar";

export const Route = createFileRoute("/_authed/hall-da-fama")({
  component: HallPage,
});

function HallPage() {
  const fetchHall = useServerFn(getHallOfFame);
  const [editionId, setEditionId] = useState(undefined);
  const { data, isLoading } = useQuery({
    queryKey: ["hall", editionId || "current"],
    queryFn: () => fetchHall({ data: { editionId } }),
  });

  if (isLoading) return <PageLoading label="Abrindo o Hall da Fama..." />;

  const awards = data?.awards || [];
  const medals = data?.medals || [];
  const participantMedals = data?.participantMedals || [];

  return (
    <div className="mx-auto max-w-6xl px-5 py-8 sm:px-8">
      <div className="mb-6 flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-[10px] font-bold uppercase tracking-[0.35em] text-[#E6C97E]/80">Pichu Awards</p>
          <h1 className="mt-2 font-display text-[clamp(1.8rem,4vw,3rem)] font-bold uppercase tracking-tight text-white">
            Hall da Fama
          </h1>
          <p className="mt-2 max-w-2xl text-sm text-white/45">
            Premiações especiais e medalhas permanentes. Nada aqui dá ponto no ranking — é só glória, humilhação e história.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          {data?.edition && data.awardsRevealed && (
            <Link
              to="/resultado"
              search={{ edicao: data.edition.id }}
              className="inline-flex min-h-[42px] items-center gap-2 rounded-xl border border-[#E6C97E]/30 bg-[#E6C97E]/10 px-4 text-[10px] font-bold uppercase tracking-[0.14em] text-[#E6C97E] transition hover:bg-[#E6C97E]/20"
            >
              <Trophy className="h-3.5 w-3.5" /> Ver cerimônia
            </Link>
          )}
          <select
            value={editionId || data?.edition?.id || ""}
            onChange={(e) => setEditionId(e.target.value || undefined)}
            className="min-h-[42px] rounded-xl border border-white/12 bg-[#0D0F13] px-3 text-sm text-white outline-none"
          >
            {(data?.editions || []).map((e) => (
              <option key={e.id} value={e.id}>
                {e.name}{e.is_current ? " (atual)" : ""} · {STATUS_LABELS[e.status] || "Em preparação"}
              </option>
            ))}
          </select>
        </div>
      </div>

      {data?.edition && !data.awardsRevealed && (
        <div className="mb-6 flex items-start gap-3 rounded-2xl border border-[#E6C97E]/20 bg-[#E6C97E]/[0.05] p-4">
          <Lock className="mt-0.5 h-4 w-4 shrink-0 text-[#E6C97E]/80" />
          <div>
            <p className="text-[11px] font-bold uppercase tracking-[0.18em] text-[#E6C97E]/85">Premiações lacradas</p>
            <p className="mt-1 text-sm leading-relaxed text-white/50">
              {data.edition.name} ainda não foi encerrada. Os premiados desta edição aparecem aqui assim que o administrador
              marcar a edição como <span className="text-white/75">Encerrada</span>.
            </p>
          </div>
        </div>
      )}

      {!data?.edition ? (
        <EmptyState icon={Sparkles} title="Nenhuma edição" description="Crie uma edição para começar a registrar premiações e medalhas." />
      ) : (
        <div className="space-y-10">
          <section>
            <div className="mb-4 flex items-center gap-2">
              <Trophy className="h-5 w-5 text-[#E6C97E]" />
              <h2 className="font-display text-lg font-bold uppercase tracking-wide text-white">Premiações da edição</h2>
              <span className="text-[11px] text-white/35">· {data.edition.name}</span>
            </div>
            <div className="grid gap-3 md:grid-cols-2">
              {awards.map((award) => (
                <AwardCard key={award.key} award={award} />
              ))}
            </div>
          </section>

          <section>
            <div className="mb-4">
              <h2 className="font-display text-lg font-bold uppercase tracking-wide text-white">Medalhas da edição</h2>
              <p className="mt-1 text-sm text-white/45">
                {data.awardsRevealed
                  ? "Quem desbloqueou cada medalha nesta edição."
                  : "As medalhas desta edição também são reveladas no encerramento."}
              </p>
            </div>
            <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
              {medals.map((medal) => (
                <div key={medal.key} className="rounded-2xl border border-white/10 bg-[#0D0F13]/80 p-4">
                  <MedalBadge medal={{ ...medal, unlocked: (medal.winners || []).length > 0, count: (medal.winners || []).length }} />
                  <div className="mt-3 border-t border-white/[0.06] pt-3">
                    {(medal.winners || []).length ? (
                      <div className="flex flex-wrap gap-2">
                        {medal.winners.map((w) => (
                          <span key={`${medal.key}-${w.user_id}`} className="inline-flex items-center gap-1.5 rounded-full border border-white/10 bg-white/[0.03] px-2 py-1 text-[10px] text-white/75">
                            <Avatar name={w.name} src={w.avatar_url} className="h-4 w-4 text-[7px]" />
                            {w.name}
                          </span>
                        ))}
                      </div>
                    ) : (
                      <p className="text-[10px] text-white/30">
                        {medal.hidden ? "Lacrada até o encerramento." : "Ninguém desbloqueou (ainda)."}
                      </p>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </section>

          <section className="pb-10">
            <div className="mb-4">
              <h2 className="font-display text-lg font-bold uppercase tracking-wide text-white">Coleção por participante</h2>
              <p className="mt-1 text-sm text-white/45">
                Medalhas permanentes acumuladas no perfil de cada participante.
                {!data.awardsRevealed && " Só entram medalhas de edições já encerradas."}
              </p>
            </div>
            <div className="space-y-3">
              {participantMedals.length === 0 && (
                <p className="rounded-2xl border border-dashed border-white/10 bg-white/[0.015] px-4 py-6 text-sm text-white/40">
                  Ainda não há medalhas reveladas. Elas aparecem aqui quando a primeira edição for encerrada.
                </p>
              )}
              {participantMedals.map((p) => (
                <div key={p.user_id} className="rounded-2xl border border-white/10 bg-[#0D0F13]/70 p-4">
                  <div className="mb-3 flex items-center gap-3">
                    <Avatar name={p.name} src={p.avatar_url} size="md" />
                    <div className="min-w-0 flex-1">
                      <p className="truncate font-display text-sm font-bold uppercase tracking-wide text-white">{p.name}</p>
                      <p className="text-[11px] text-white/40">{p.unlockedCount}/{(p.medals || []).length} medalhas · {p.totalAwards} premiação(ões)</p>
                    </div>
                  </div>
                  <div className="grid gap-2 sm:grid-cols-2 xl:grid-cols-5">
                    {(p.medals || []).map((m) => (
                      <MedalBadge key={`${p.user_id}-${m.key}`} medal={m} size="sm" showEdition />
                    ))}
                  </div>
                </div>
              ))}
            </div>
          </section>
        </div>
      )}
    </div>
  );
}
