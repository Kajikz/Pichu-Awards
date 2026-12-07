import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { Trophy, Crown, Target, ListChecks, Sparkles } from "lucide-react";
import { getFinalResult } from "@/lib/server-fns";
import PageLoading from "@/components/shared/PageLoading";
import EmptyState from "@/components/shared/EmptyState";
import ChampionStage from "@/components/result/ChampionStage";
import RankingTable from "@/components/ranking/RankingTable";
import Avatar from "@/components/shared/Avatar";
import OfficialResults from "@/components/result/OfficialResults";
import AwardsCeremony from "@/components/awards/AwardsCeremony";
import AwardsLocked from "@/components/awards/AwardsLocked";
import { useAuth } from "@/lib/AuthContext";

export const Route = createFileRoute("/_authed/resultado")({
  validateSearch: (search) => ({ edicao: search.edicao || undefined }),
  component: ResultPage,
});

function ResultPage() {
  const { edicao } = Route.useSearch();
  const { user } = useAuth();
  const fetchResult = useServerFn(getFinalResult);
  const { data, isLoading } = useQuery({
    queryKey: ["result", edicao || "current"],
    queryFn: () => fetchResult({ data: { editionId: edicao } }),
  });

  if (isLoading) return <PageLoading label="Abrindo o envelope..." />;
  if (!data?.edition) {
    return (
      <div className="mx-auto max-w-3xl px-5 py-16">
        <EmptyState icon={Trophy} title="Sem resultado disponível" description="Nenhuma edição encontrada." />
      </div>
    );
  }

  const champion = data.rows[0] || null;
  const runnersUp = data.rows.slice(1, 3);

  return (
    <div className="mx-auto max-w-5xl px-5 py-8 sm:px-8">
      <div className="mb-6 text-center">
        <p className="text-[10px] font-bold uppercase tracking-[0.4em] text-[#E6C97E]/80">
          {data.edition.name} · {data.edition.year}
        </p>
        <h1 className="mt-2 font-display text-[clamp(1.6rem,4vw,2.6rem)] font-bold uppercase tracking-tight text-white">
          Resultado final
        </h1>
        <p className="mt-2 text-sm text-white/45">
          {data.announced} de {data.total} categorias anunciadas
          {!data.complete && " — a cerimônia ainda não terminou"}
        </p>
      </div>

      {champion ? (
        <>
          <ChampionStage champion={champion} celebrate={data.complete} />

          {runnersUp.length > 0 && (
            <div className="mt-4 grid gap-3 sm:grid-cols-2">
              {runnersUp.map((row) => (
                <div
                  key={row.id}
                  className="flex items-center gap-3 rounded-2xl border border-white/10 bg-[#0D0F13]/80 p-4"
                >
                  <span className="font-display text-lg font-bold text-white/40">{row.position}º</span>
                  <Avatar name={row.name} src={row.avatar_url} size="md" />
                  <div className="min-w-0 flex-1">
                    <p className="truncate font-display text-base font-bold uppercase tracking-wide text-white">
                      {row.name}
                    </p>
                    <p className="text-[11px] text-white/40">
                      {row.hits} acertos · {row.accuracy}% de precisão
                    </p>
                  </div>
                  <span className="font-display text-xl font-bold tabular-nums text-white">{row.points}</span>
                </div>
              ))}
            </div>
          )}

          <div className="mt-6 grid gap-3 sm:grid-cols-3">
            <div className="rounded-2xl border border-white/10 bg-white/[0.02] p-4">
              <Target className="mb-2 h-4 w-4 text-[#00E5FF]" />
              <p className="text-[10px] uppercase tracking-[0.2em] text-white/40">Melhor precisão</p>
              <p className="mt-1 font-display text-lg font-bold text-white">
                {data.bestAccuracy ? `${data.bestAccuracy.name} · ${data.bestAccuracy.accuracy}%` : "—"}
              </p>
            </div>
            <div className="rounded-2xl border border-white/10 bg-white/[0.02] p-4">
              <Crown className="mb-2 h-4 w-4 text-[#E6C97E]" />
              <p className="text-[10px] uppercase tracking-[0.2em] text-white/40">Acertaram o GOTY</p>
              <p className="mt-1 font-display text-lg font-bold text-white">
                {data.gotyWinners.length ? data.gotyWinners.join(", ") : "ninguém"}
              </p>
            </div>
            <div className="rounded-2xl border border-white/10 bg-white/[0.02] p-4">
              <ListChecks className="mb-2 h-4 w-4 text-[#7928CA]" />
              <p className="text-[10px] uppercase tracking-[0.2em] text-white/40">Pontos distribuídos</p>
              <p className="mt-1 font-display text-lg font-bold text-white">{data.totalPoints}</p>
            </div>
          </div>

          <section className="mt-8">
            <h2 className="mb-3 font-display text-lg font-bold uppercase tracking-wide text-white">
              Classificação final
            </h2>
            <RankingTable rows={data.rows} meUserId={user?.id} />
          </section>

          <section className="mt-8">
            {data.awardsRevealed ? (
              <AwardsCeremony
                awards={data.awards || []}
                medals={data.medals || []}
                editionName={data.edition?.name || ""}
                editionId={data.edition?.id || ""}
                meUserId={user?.id}
                autoOpen
              />
            ) : (
              <AwardsLocked awards={data.awards || []} medals={data.medals || []} editionName={data.edition?.name || ""} />
            )}
          </section>

          <section className="mt-8 pb-10">
            <div className="mb-4 flex flex-wrap items-end justify-between gap-3">
              <div>
                <h2 className="font-display text-lg font-bold uppercase tracking-wide text-white">
                  Resultados oficiais
                </h2>
                <p className="mt-1 text-sm text-white/45">
                  Abra uma categoria para ver os indicados e quem votou em cada um. Passe o mouse no avatar para ver o nome.
                </p>
              </div>
              <p className="text-[11px] uppercase tracking-[0.16em] text-white/35">
                {data.announced}/{data.total} anunciadas
              </p>
            </div>
            <OfficialResults results={data.results} canSeeOthers={data.canSeeOthers} />
          </section>
        </>
      ) : (
        <EmptyState
          icon={Sparkles}
          title="Ainda não há vencedores"
          description="Assim que o administrador lançar os primeiros resultados, a cerimônia de encerramento aparece aqui."
          actionLabel="Ver arena ao vivo"
          actionTo="/ao-vivo"
        />
      )}

      <div className="pb-8 text-center">
        <Link to="/historico" className="text-xs font-semibold uppercase tracking-[0.18em] text-white/40 hover:text-[#E6C97E]">
          Histórico de edições →
        </Link>
      </div>
    </div>
  );
}