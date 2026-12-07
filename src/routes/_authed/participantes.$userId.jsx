import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { Settings, UserRound, ArrowLeft, Lock } from "lucide-react";
import { getProfile } from "@/lib/server-fns";
import PageLoading from "@/components/shared/PageLoading";
import EmptyState from "@/components/shared/EmptyState";
import Avatar from "@/components/shared/Avatar";
import ProfileStats from "@/components/profile/ProfileStats";
import ProfileHistory from "@/components/profile/ProfileHistory";
import CurrentStanding from "@/components/profile/CurrentStanding";
import MedalBadge from "@/components/awards/MedalBadge";
import AwardCard from "@/components/awards/AwardCard";

export const Route = createFileRoute("/_authed/participantes/$userId")({
  component: MemberProfilePage,
});

function MemberProfilePage() {
  const { userId } = Route.useParams();
  const fetchProfile = useServerFn(getProfile);
  const { data, isLoading } = useQuery({
    queryKey: ["profile", userId],
    queryFn: () => fetchProfile({ data: { userId } }),
  });

  if (isLoading) return <PageLoading label="Abrindo o perfil..." />;

  if (!data?.participant) {
    return (
      <div className="mx-auto max-w-3xl px-5 py-16">
        <EmptyState
          icon={UserRound}
          title="Perfil não encontrado"
          description="Esse participante não faz parte do bolão."
        />
      </div>
    );
  }

  const current = data.history.find((entry) => entry.isCurrent) || null;
  const since = data.participant.since ? new Date(data.participant.since).getFullYear() : null;

  return (
    <div className="mx-auto max-w-4xl px-5 py-8 sm:px-8">
      <Link
        to="/participantes"
        className="mb-6 inline-flex items-center gap-1.5 text-[10px] font-semibold uppercase tracking-[0.2em] text-white/40 transition hover:text-[#E6C97E]"
      >
        <ArrowLeft className="h-3 w-3" /> todos os participantes
      </Link>

      <section className="relative overflow-hidden rounded-2xl border border-white/10 bg-[#0D0F13]/80 p-6 sm:p-8">
        <span className="pointer-events-none absolute inset-x-0 top-0 h-px gold-rule" aria-hidden="true" />
        <div className="flex flex-wrap items-center gap-5">
          <Avatar name={data.participant.display_name} src={data.participant.avatar_url} size="xl" />
          <div className="min-w-0">
            <h1 className="font-display text-[clamp(1.6rem,4vw,2.4rem)] font-bold leading-tight text-white">
              {data.participant.display_name}
            </h1>
            <p className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-1 text-[10px] uppercase tracking-[0.18em] text-white/35">
              {data.isMe && <span className="text-[#E6C97E]">você</span>}
              {since && <span>no bolão desde {since}</span>}
              {data.stats.titles > 0 && (
                <span className="text-[#E6C97E]">
                  {data.stats.titles} {data.stats.titles === 1 ? "título" : "títulos"}
                </span>
              )}
              {data.stats.bestEdition && <span>melhor: {data.stats.bestPosition}º em {data.stats.bestEdition}</span>}
            </p>
          </div>
          {data.isMe && (
            <Link
              to="/perfil"
              className="ml-auto inline-flex items-center gap-2 rounded-full border border-white/12 px-4 py-2 text-[10px] font-semibold uppercase tracking-[0.18em] text-white/70 transition hover:border-[#E6C97E]/50 hover:text-white"
            >
              <Settings className="h-3.5 w-3.5" /> editar perfil
            </Link>
          )}
        </div>

        <div className="mt-6">
          <ProfileStats stats={data.stats} />
        </div>
      </section>

      <section className="mt-6">
        <CurrentStanding standing={data.current || current} submitted={!!data.participant.submitted} />
      </section>

      {data.currentAwardsRevealed === false && (
        <section className="mt-6 flex items-start gap-3 rounded-2xl border border-[#E6C97E]/20 bg-[#E6C97E]/[0.05] p-4">
          <Lock className="mt-0.5 h-4 w-4 shrink-0 text-[#E6C97E]/80" />
          <p className="text-sm leading-relaxed text-white/50">
            As premiações desta edição estão lacradas e serão reveladas no encerramento.
          </p>
        </section>
      )}

      {(data.medals || []).length > 0 && (
        <section className="mt-8">
          <div className="mb-3">
            <h2 className="text-[10px] font-semibold uppercase tracking-[0.26em] text-[#E6C97E]/80">Medalhas</h2>
            <p className="mt-1 text-sm text-white/45">Conquistas permanentes desbloqueadas nas edições.</p>
          </div>
          <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
            {data.medals.map((medal) => (
              <MedalBadge key={medal.key} medal={medal} showEdition />
            ))}
          </div>
        </section>
      )}

      {(data.specialAwards || []).length > 0 && (
        <section className="mt-8">
          <div className="mb-3">
            <h2 className="text-[10px] font-semibold uppercase tracking-[0.26em] text-[#E6C97E]/80">Premiações especiais</h2>
            <p className="mt-1 text-sm text-white/45">Prêmios recebidos nas edições (não dão pontos).</p>
          </div>
          <div className="grid gap-3 md:grid-cols-2">
            {data.specialAwards.map((award, index) => (
              <AwardCard
                key={`${award.key}-${award.editionId}-${index}`}
                award={{ ...award, enabled: true, available: true, winners: [{ user_id: data.participant.id, name: data.participant.display_name, avatar_url: data.participant.avatar_url, note: `${award.editionName}${award.note ? ` · ${award.note}` : ""}` }] }}
                compact
              />
            ))}
          </div>
        </section>
      )}

      <section className="mt-8">
        <h2 className="mb-3 text-[10px] font-semibold uppercase tracking-[0.26em] text-[#E6C97E]/80">
          trajetória nas edições
        </h2>
        <ProfileHistory
          history={data.history}
          emptyLabel="Ainda não registrou palpites em nenhuma edição."
          isMe={!!data.isMe}
        />
      </section>
    </div>
  );
}