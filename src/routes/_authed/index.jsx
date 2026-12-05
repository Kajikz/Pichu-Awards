import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { Radio, Sparkles, ShieldCheck, CheckCircle2, AlertTriangle, Clock3, Lock, ArrowRight, Trophy } from "lucide-react";
import { getHome } from "@/lib/server-fns";
import { PHASE_LABELS } from "@/lib/scoring";
import HeroStage from "@/components/home/HeroStage";
import GotySpotlight from "@/components/home/GotySpotlight";
import LeaderboardRail from "@/components/home/LeaderboardRail";
import CategoryPreviewStrip from "@/components/home/CategoryPreviewStrip";
import BallotBoard from "@/components/home/BallotBoard";
import PageLoading from "@/components/shared/PageLoading";
import EmptyState from "@/components/shared/EmptyState";
import { formatDateTime, formatTime } from "@/lib/format";

export const Route = createFileRoute("/_authed/")({
  component: HomePage,
});

const CTA_BY_PHASE = {
  draft: { to: "/palpites", label: "Ver categorias" },
  voting: { to: "/palpites", label: "Fazer meus palpites" },
  locked: { to: "/ranking", label: "Ver classificação" },
  live: { to: "/ao-vivo", label: "Entrar na arena ao vivo" },
  finished: { to: "/ranking", label: "Ver classificação" },
};

function getStatusCopy({ phase, mySubmitted, deadlinePassed, deadline }) {
  if (phase === "draft") {
    return {
      icon: Lock,
      tone: "muted",
      title: "Votação ainda não abriu",
      detail: "O admin está preparando a edição. Você já pode ver as categorias.",
    };
  }
  if (mySubmitted) {
    return {
      icon: CheckCircle2,
      tone: "ok",
      title: "Sua cédula foi enviada",
      detail: deadlinePassed
        ? "Votação encerrada. Você pode ver os palpites de quem participou."
        : "Você pode ver os palpites de quem também já enviou.",
    };
  }
  if (phase === "voting") {
    return {
      icon: Clock3,
      tone: "warn",
      title: "Você ainda não enviou seus palpites",
      detail: deadline ? `Prazo: ${formatDateTime(deadline)}.` : "Envie para liberar a visualização de quem já votou.",
    };
  }
  return {
    icon: AlertTriangle,
    tone: "warn",
    title: "Você não enviou seus palpites",
    detail: "O prazo acabou, mas você ainda pode ver os palpites de quem participou.",
  };
}

function StatusBar({ phase, participant, stats, edition }) {
  const mySubmitted = !!participant?.submitted;
  const votingOpen = phase === "voting";
  const draft = phase === "draft";
  const deadlinePassed = !votingOpen && !draft;
  const submittedCount = stats.submittedCount ?? 0;
  const totalPeople = stats.participants || 0;
  const status = getStatusCopy({ phase, mySubmitted, deadlinePassed, deadline: edition.predictions_deadline });
  const Icon = status.icon;

  const toneClass =
    status.tone === "ok"
      ? "border-[#10B981]/25 bg-[#10B981]/[0.07] text-[#6EE7B7]"
      : status.tone === "warn"
        ? "border-[#F59E0B]/25 bg-[#F59E0B]/[0.07] text-[#FCD34D]"
        : "border-white/10 bg-white/[0.03] text-white/60";

  const action =
    votingOpen && !mySubmitted
      ? { to: "/palpites", label: "Fazer meus palpites", primary: true }
      : phase === "finished"
        ? { to: "/palpites", label: "Ver meus palpites", primary: false }
        : { to: phase === "live" ? "/ao-vivo" : "/palpites", label: mySubmitted ? "Ver meus palpites" : "Ver categorias", primary: false };

  return (
    <section className="rounded-2xl border border-white/10 bg-[#0D0F13]/75 px-4 py-4 sm:px-5">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex min-w-0 items-start gap-3">
          <span className={`mt-0.5 inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-full border ${toneClass}`}>
            <Icon className="h-4 w-4" />
          </span>
          <div className="min-w-0">
            <p className="text-sm font-semibold text-white">{status.title}</p>
            <p className="mt-1 text-sm text-white/45">{status.detail}</p>
          </div>
        </div>

        <div className="flex shrink-0 items-center gap-3 self-start sm:self-auto">
          <div className="text-right">
            <p className="font-display text-xl font-bold tabular-nums text-white">
              {submittedCount}
              <span className="text-white/35">/{totalPeople}</span>
            </p>
            <p className="text-[9px] uppercase tracking-[0.18em] text-white/35">enviaram</p>
          </div>
          <Link
            to={action.to}
            className={
              action.primary
                ? "inline-flex min-h-[42px] items-center gap-2 rounded-full bg-[#E6C97E] px-5 text-[11px] font-bold uppercase tracking-[0.14em] text-[#0A0B0F] hover:bg-[#F3DEA8]"
                : "inline-flex min-h-[42px] items-center gap-2 rounded-full border border-white/15 px-5 text-[11px] font-semibold uppercase tracking-[0.14em] text-white/75 hover:border-white/30 hover:text-white"
            }
          >
            {action.label}
            <ArrowRight className="h-3.5 w-3.5" />
          </Link>
        </div>
      </div>
    </section>
  );
}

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

  const {
    edition,
    phase,
    stats,
    goty,
    categories,
    leaderboard,
    lastAnnounced,
    isAdmin,
    ballotBoard = [],
    participant,
  } = data;
  const cta = CTA_BY_PHASE[phase] || CTA_BY_PHASE.voting;
  const mySubmitted = !!participant?.submitted;
  const votingOpen = phase === "voting";
  const draft = phase === "draft";
  const deadlinePassed = !votingOpen && !draft;
  const submittedCount = stats.submittedCount ?? 0;

  return (
    <>
      <HeroStage
        phase={phase}
        phaseLabel={PHASE_LABELS[phase]}
        eyebrow={`Edição ${edition.year} · bolão entre amigos`}
        tagline={edition.tagline}
        eventTarget={edition.event_datetime}
        cta={cta}
      />

      <div className="mx-auto max-w-7xl space-y-6 px-4 pb-12 pt-6 sm:px-6">
        <StatusBar phase={phase} participant={participant} stats={stats} edition={edition} />

        {phase === "live" && lastAnnounced && (
          <div className="flex flex-wrap items-center gap-3 rounded-2xl border border-[#10B981]/35 bg-[#10B981]/[0.07] px-4 py-3.5">
            <span className="inline-flex items-center gap-2 rounded-full bg-[#10B981] px-3 py-1 text-[10px] font-bold uppercase tracking-[0.18em] text-[#05110C]">
              <Radio className="h-3 w-3 animate-pulse" /> Ao vivo
            </span>
            <p className="min-w-0 flex-1 text-sm text-white/80">
              <span className="text-white/50">Última anunciada:</span>{" "}
              <strong className="font-semibold text-white">{lastAnnounced.categoryName}</strong>{" "}
              <span className="text-white/35">—</span> <span className="text-[#E6C97E]">{lastAnnounced.nomineeName}</span>
              <span className="ml-2 text-xs text-white/35">{formatTime(lastAnnounced.at)}</span>
            </p>
            <Link to="/ao-vivo" className="text-xs font-semibold uppercase tracking-[0.16em] text-[#10B981] hover:text-[#34D399]">
              Acompanhar →
            </Link>
          </div>
        )}

        {phase === "finished" && (
          <div className="relative overflow-hidden rounded-2xl border border-[#E6C97E]/35 bg-gradient-to-r from-[#E6C97E]/[0.12] via-[#0D0F13]/90 to-[#0D0F13]/90 px-5 py-5 sm:px-6">
            <div className="absolute inset-y-0 right-0 w-40 bg-[radial-gradient(circle_at_center,rgba(230,201,126,0.18),transparent_70%)]" />
            <div className="relative flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
              <div className="flex items-start gap-4">
                <span className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-full border border-[#E6C97E]/35 bg-[#E6C97E]/10 text-[#E6C97E]">
                  <Trophy className="h-5 w-5" />
                </span>
                <div>
                  <p className="text-[10px] font-semibold uppercase tracking-[0.24em] text-[#E6C97E]/80">resultado disponível</p>
                  <h2 className="mt-1 font-display text-xl font-bold uppercase tracking-wide text-white sm:text-2xl">
                    Cerimônia encerrada
                  </h2>
                  <p className="mt-1.5 text-sm text-white/55">
                    A classificação final já está pronta. Abra para ver o campeão e os destaques.
                  </p>
                </div>
              </div>
              <Link
                to="/resultado"
                className="inline-flex min-h-[46px] items-center justify-center gap-2 self-start rounded-full bg-[#E6C97E] px-6 text-[11px] font-bold uppercase tracking-[0.16em] text-[#0A0B0F] transition hover:bg-[#F3DEA8] sm:self-auto"
              >
                Ver resultado final
                <ArrowRight className="h-4 w-4" />
              </Link>
            </div>
          </div>
        )}

        {isAdmin && (
          <Link
            to="/admin"
            className="flex items-center gap-3 rounded-xl border border-[#E6C97E]/20 bg-[#E6C97E]/[0.04] px-4 py-3 text-xs text-[#E6C97E]/85 transition hover:bg-[#E6C97E]/[0.08]"
          >
            <ShieldCheck className="h-4 w-4" />
            <span>Você é o administrador. Abrir painel de controle.</span>
          </Link>
        )}

        <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_340px]">
          <div className="space-y-6">
            {goty && goty.nominees.length > 0 && (
              <GotySpotlight
                category={goty}
                nominees={goty.nominees}
                pickedNomineeId={data.myGotyPick}
                winnerNomineeId={goty.winnerNomineeId}
                editable={votingOpen}
              />
            )}

            {categories.length > 0 ? (
              <CategoryPreviewStrip categories={categories.slice(0, 8)} />
            ) : (
              <EmptyState
                icon={Sparkles}
                title="Categorias em preparação"
                description="O administrador ainda não cadastrou as categorias desta edição."
              />
            )}
          </div>

          <div className="space-y-6">
            <LeaderboardRail rows={leaderboard} revealed={data.revealed || stats.announced > 0} />
            <BallotBoard
              members={ballotBoard}
              viewerSubmitted={mySubmitted}
              deadlinePassed={deadlinePassed}
              total={stats.participants || 0}
              submittedCount={submittedCount}
            />
          </div>
        </div>
      </div>
    </>
  );
}
