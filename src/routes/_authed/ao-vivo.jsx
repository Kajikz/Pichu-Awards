import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { Radio, EyeOff, Trophy } from "lucide-react";
import { getLive } from "@/lib/server-fns";
import PageLoading from "@/components/shared/PageLoading";
import EmptyState from "@/components/shared/EmptyState";
import LiveCategoryCard from "@/components/live/LiveCategoryCard";
import PhaseBadge from "@/components/shared/PhaseBadge";
import Avatar from "@/components/shared/Avatar";
import { formatTime } from "@/lib/format";

export const Route = createFileRoute("/_authed/ao-vivo")({
  component: LivePage,
});

function LivePage() {
  const fetchLive = useServerFn(getLive);
  const { data, isLoading } = useQuery({
    queryKey: ["live"],
    queryFn: () => fetchLive({ data: {} }),
    refetchInterval: 6000,
  });

  if (isLoading) return <PageLoading label="Conectando à transmissão..." />;
  if (!data?.edition) {
    return (
      <div className="mx-auto max-w-3xl px-5 py-16">
        <EmptyState icon={Radio} title="Nenhuma edição ao vivo" description="A arena abre quando a edição estiver configurada." />
      </div>
    );
  }

  const latest = data.lastAnnounced;
  const latestCategory = latest ? data.categories.find((c) => c.id === latest.id) : null;
  const pending = data.categories.filter((c) => !c.winner);

  return (
    <div className="mx-auto max-w-6xl px-5 py-8 sm:px-8">
      <div className="mb-6 flex flex-wrap items-end justify-between gap-4 border-b border-white/8 pb-6">
        <div>
          <PhaseBadge phase={data.phase} label={data.phase === "live" ? "Transmissão ao vivo" : "Arena do bolão"} className="mb-3" />
          <h1 className="font-display text-[clamp(1.7rem,4vw,2.75rem)] font-bold uppercase leading-tight tracking-tight text-white">
            Acompanhamento ao vivo
          </h1>
          <p className="mt-2 text-sm text-white/50">
            {data.announced} de {data.total} categorias anunciadas · atualiza sozinho a cada resultado
          </p>
        </div>
        <Link
          to="/ranking"
          className="inline-flex min-h-[44px] items-center gap-2 rounded-full border border-[#E6C97E]/40 px-5 text-xs font-bold uppercase tracking-[0.16em] text-[#E6C97E] hover:bg-[#E6C97E]/10"
        >
          <Trophy className="h-3.5 w-3.5" /> Classificação completa
        </Link>
      </div>

      {latest && (
        <div className="mb-6 overflow-hidden rounded-2xl border border-[#10B981]/35 bg-gradient-to-r from-[#10B981]/12 via-transparent to-[#7928CA]/12 p-5">
          <p className="flex items-center gap-2 text-[10px] font-bold uppercase tracking-[0.24em] text-[#10B981]">
            <Radio className="h-3 w-3 animate-pulse" /> última categoria anunciada
          </p>
          <p className="mt-2 font-display text-2xl font-bold uppercase tracking-wide text-white sm:text-3xl">
            {latest.categoryName}
          </p>
          <p className="mt-1 text-lg text-[#E6C97E]">
            {latest.nomineeName}
            <span className="ml-2 text-xs text-white/40">{formatTime(latest.at)}</span>
          </p>
          {latestCategory && (
            <p className="mt-2 text-xs text-white/45">
              {latestCategory.hits.length} {latestCategory.hits.length === 1 ? "acerto" : "acertos"} ·{" "}
              {latestCategory.hits.length * latest.points} pontos distribuídos
            </p>
          )}
        </div>
      )}

      {!data.revealed && (
        <div className="mb-6 flex items-start gap-2 rounded-xl border border-white/10 bg-white/[0.03] px-4 py-3 text-sm text-white/55">
          <EyeOff className="mt-0.5 h-4 w-4 shrink-0 text-[#E6C97E]/80" />
          Os palpites de todos serão revelados automaticamente no início oficial da cerimônia.
        </div>
      )}

      <section className="mb-8">
        <h2 className="mb-3 font-display text-sm font-bold uppercase tracking-[0.22em] text-white/60">Placar ao vivo</h2>
        <div className="no-scrollbar -mx-5 flex gap-2.5 overflow-x-auto px-5 pb-1 sm:mx-0 sm:px-0">
          {data.rows.slice(0, 8).map((row) => (
            <div
              key={row.id}
              className="min-w-[168px] rounded-xl border border-white/10 bg-[#0D0F13]/80 p-3"
            >
              <div className="flex items-center gap-2">
                <span className="font-display text-xs font-bold text-[#E6C97E]">{row.position}</span>
                <Avatar name={row.name} src={row.avatar_url} size="sm" />
                <p className="min-w-0 flex-1 truncate text-xs font-semibold text-white">{row.name}</p>
              </div>
              <div className="mt-2 flex items-baseline justify-between">
                <span className="font-display text-xl font-bold tabular-nums text-white">{row.points}</span>
                <span className="text-[10px] text-white/40">
                  <span className="text-[#10B981]">{row.hits}</span> / <span className="text-[#EF4444]">{row.misses}</span>
                </span>
              </div>
            </div>
          ))}
        </div>
      </section>

      <div className="grid gap-3 md:grid-cols-2">
        {data.categories.map((category) => (
          <LiveCategoryCard
            key={category.id}
            category={category}
            revealed={data.revealed}
            isLatest={latest?.id === category.id}
          />
        ))}
      </div>

      {pending.length > 0 && (
        <p className="mt-6 text-center text-[11px] uppercase tracking-[0.2em] text-white/25">
          {pending.length} {pending.length === 1 ? "categoria aguardando" : "categorias aguardando"} resultado
        </p>
      )}
    </div>
  );
}