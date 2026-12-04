import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { Radio, Sparkles, ShieldCheck } from "lucide-react";
import { getHome } from "@/lib/server-fns";
import { PHASE_LABELS } from "@/lib/scoring";
import HeroStage from "@/components/home/HeroStage";
import GotySpotlight from "@/components/home/GotySpotlight";
import LeaderboardRail from "@/components/home/LeaderboardRail";
import CategoryPreviewStrip from "@/components/home/CategoryPreviewStrip";
import BallotStatusBar from "@/components/ballot/BallotStatusBar";
import PageLoading from "@/components/shared/PageLoading";
import EmptyState from "@/components/shared/EmptyState";
import { formatTime } from "@/lib/format";

export const Route = createFileRoute("/_authed/")({
  component: HomePage,
});

const CTA_BY_PHASE = {
  voting: { to: "/palpites", label: "Fazer meus palpites" },
  locked: { to: "/ranking", label: "Ver classificação" },
  live: { to: "/ao-vivo", label: "Entrar na arena ao vivo" },
  finished: { to: "/resultado", label: "Ver o resultado final" },
};

function HomePage() {
  const fetchHome = useServerFn(getHome);
  const { data, isLoading } = useQuery({
    queryKey: ["home"],
    queryFn: () => fetchHome({ data: {} }),
    refetchInterval: 8000,
  });

  if (isLoading) return <PageLoading />;

  if (!data?.edition) {
    return (
      <div className="mx-auto max-w-3xl px-5 py-20">
        <EmptyState
          icon={Sparkles}
          title="A próxima cerimônia ainda não foi anunciada"
          description="Nenhuma edição do bolão foi configurada. O administrador principal pode criar a edição, as categorias e os indicados."
          actionLabel={data?.isAdmin ? "Configurar edição" : undefined}
          actionTo={data?.isAdmin ? "/admin" : undefined}
        />
      </div>
    );
  }

  const { edition, phase, stats, goty, categories, leaderboard, lastAnnounced, isAdmin } = data;
  const cta = CTA_BY_PHASE[phase] || CTA_BY_PHASE.voting;

  return (
    <>
      <HeroStage
        phase={phase}
        phaseLabel={phase === "voting" ? "Votação aberta" : PHASE_LABELS[phase]}
        eyebrow={`Edição ${edition.year} · bolão entre amigos`}
        tagline={edition.tagline}
        eventTarget={edition.event_datetime}
        cta={cta}
        participants={stats.participants}
        selected={stats.selected}
        total={stats.total}
      />

      {phase === "voting" && (
        <BallotStatusBar
          selected={stats.selected}
          total={stats.total}
          canEdit
          deadline={edition.predictions_deadline}
          phase={phase}
        />
      )}

      <div className="mx-auto max-w-6xl px-5 py-10 sm:px-8">
        {phase === "live" && lastAnnounced && (
          <div className="mb-8 flex flex-wrap items-center gap-4 rounded-2xl border border-[#10B981]/35 bg-[#10B981]/8 px-5 py-4">
            <span className="inline-flex items-center gap-2 rounded-full bg-[#10B981] px-3 py-1 text-[10px] font-bold uppercase tracking-[0.18em] text-[#05110C]">
              <Radio className="h-3 w-3 animate-pulse" /> Ao vivo
            </span>
            <p className="text-sm text-white/80">
              Última categoria anunciada:{" "}
              <strong className="font-semibold text-white">{lastAnnounced.categoryName}</strong> —{" "}
              <span className="text-[#E6C97E]">{lastAnnounced.nomineeName}</span>
              <span className="ml-2 text-xs text-white/40">{formatTime(lastAnnounced.at)}</span>
            </p>
            <Link
              to="/ao-vivo"
              className="ml-auto text-xs font-semibold uppercase tracking-[0.18em] text-[#10B981] hover:text-[#34D399]"
            >
              Acompanhar →
            </Link>
          </div>
        )}

        {phase === "finished" && (
          <div className="mb-8 flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-[#E6C97E]/35 bg-[#E6C97E]/8 px-5 py-4">
            <p className="text-sm text-white/80">
              A cerimônia terminou.{" "}
              {leaderboard[0] ? (
                <>
                  <strong className="text-[#E6C97E]">{leaderboard[0].name}</strong> é o campeão do bolão.
                </>
              ) : (
                "Confira a classificação final."
              )}
            </p>
            <Link
              to="/resultado"
              className="text-xs font-semibold uppercase tracking-[0.18em] text-[#E6C97E] hover:text-[#F3DEA8]"
            >
              Ver cerimônia de encerramento →
            </Link>
          </div>
        )}

        <div className="grid gap-6 lg:grid-cols-[minmax(0,7fr)_minmax(0,3fr)]">
          <div>
            {goty ? (
              <GotySpotlight
                category={goty}
                nominees={goty.nominees}
                pickedNomineeId={data.myGotyPick}
                winnerNomineeId={goty.winnerNomineeId}
                editable={phase === "voting"}
              />
            ) : (
              <EmptyState
                icon={Sparkles}
                title="Categorias em preparação"
                description="O administrador ainda não cadastrou as categorias desta edição."
              />
            )}

            {categories.length > 0 && <CategoryPreviewStrip categories={categories.slice(0, 10)} />}

            {isAdmin && (
              <Link
                to="/admin"
                className="mt-8 flex items-center gap-3 rounded-2xl border border-[#E6C97E]/25 bg-[#E6C97E]/5 px-5 py-4 text-sm text-white/70 transition hover:border-[#E6C97E]/50"
              >
                <ShieldCheck className="h-4 w-4 text-[#E6C97E]" />
                Painel do administrador — lançar resultados durante a transmissão
                <span className="ml-auto text-[#E6C97E]">→</span>
              </Link>
            )}
          </div>

          <LeaderboardRail rows={leaderboard} revealed={data.revealed} />
        </div>
      </div>
    </>
  );
}