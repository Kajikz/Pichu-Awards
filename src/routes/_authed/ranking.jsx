import { createFileRoute } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { Trophy, Info } from "lucide-react";
import { getLeaderboard } from "@/lib/server-fns";
import { useAuth } from "@/lib/AuthContext";
import PageHeader from "@/components/shared/PageHeader";
import PageLoading from "@/components/shared/PageLoading";
import EmptyState from "@/components/shared/EmptyState";
import Podium from "@/components/ranking/Podium";
import RankingTable from "@/components/ranking/RankingTable";

export const Route = createFileRoute("/_authed/ranking")({
  component: RankingPage,
});

function RankingPage() {
  const { user } = useAuth();
  const fetchLeaderboard = useServerFn(getLeaderboard);
  const { data, isLoading } = useQuery({
    queryKey: ["ranking"],
    queryFn: () => fetchLeaderboard({ data: {} }),
    refetchInterval: 8000,
  });

  if (isLoading) return <PageLoading label="Apurando a classificação..." />;
  if (!data?.edition) {
    return (
      <div className="mx-auto max-w-3xl px-5 py-16">
        <EmptyState icon={Trophy} title="Sem edição ativa" description="A classificação aparece quando a edição estiver configurada." />
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-5xl px-5 py-8 sm:px-8">
      <PageHeader
        eyebrow={`${data.edition.name} · ${data.edition.year}`}
        title="Classificação"
        description={`${data.announced} de ${data.total} categorias anunciadas. Atualiza automaticamente a cada resultado lançado.`}
        action={
          <span className="rounded-full border border-white/12 bg-white/[0.04] px-3 py-1.5 text-[10px] font-semibold uppercase tracking-[0.18em] text-white/50">
            {data.rows.length} participantes
          </span>
        }
      />

      {data.rows.length === 0 ? (
        <EmptyState icon={Trophy} title="Ninguém no páreo ainda" description="Assim que os participantes enviarem palpites, eles aparecem aqui." />
      ) : (
        <>
          <Podium rows={data.rows} />

          <div className="mt-6">
            <RankingTable rows={data.rows} meUserId={user?.id} />
          </div>

          <div className="mt-6 flex items-start gap-2 rounded-xl border border-white/8 bg-white/[0.02] px-4 py-3 text-[11px] leading-relaxed text-white/40">
            <Info className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#E6C97E]/70" />
            <p>
              Desempate: quem acertou o Game of the Year fica à frente; depois, mais categorias acertadas; depois, mais
              pontos nas categorias de maior peso. Persistindo a igualdade, a posição é compartilhada.
            </p>
          </div>
        </>
      )}
    </div>
  );
}