import { createFileRoute, Link } from "@tanstack/react-router";
import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { toast } from "sonner";
import { Eye, Lock, PartyPopper, RefreshCw, Sparkles, ToggleLeft, ToggleRight } from "lucide-react";
import { adminGetAwardsDashboard, adminRecalcAwards, adminToggleAward } from "@/lib/awards-fns";
import { adminSetEditionStatus } from "@/lib/admin-fns";
import { STATUS_LABELS } from "@/lib/scoring";
import PageLoading from "@/components/shared/PageLoading";
import AwardCard from "@/components/awards/AwardCard";
import MedalBadge from "@/components/awards/MedalBadge";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/_authed/admin/premiacoes")({
  component: AdminAwardsPage,
});

function AdminAwardsPage() {
  const queryClient = useQueryClient();
  const fetchDashboard = useServerFn(adminGetAwardsDashboard);
  const toggleAward = useServerFn(adminToggleAward);
  const recalc = useServerFn(adminRecalcAwards);
  const setStatus = useServerFn(adminSetEditionStatus);
  const [editionId, setEditionId] = useState(undefined);

  const { data, isLoading } = useQuery({
    queryKey: ["admin-awards", editionId || "current"],
    queryFn: () => fetchDashboard({ data: { editionId } }),
  });

  const toggleMutation = useMutation({
    mutationFn: (payload) => toggleAward({ data: payload }),
    onSuccess: () => {
      toast.success("Premiação atualizada.");
      queryClient.invalidateQueries({ queryKey: ["admin-awards"] });
      queryClient.invalidateQueries({ queryKey: ["result"] });
      queryClient.invalidateQueries({ queryKey: ["hall"] });
    },
    onError: (error) => toast.error(error?.message || "Não foi possível atualizar a premiação."),
  });

  const recalcMutation = useMutation({
    mutationFn: () => recalc({ data: { editionId: data.edition.id } }),
    onSuccess: (res) => {
      toast.success(res?.summary || "Premiações recalculadas.");
      queryClient.invalidateQueries({ queryKey: ["admin-awards"] });
      queryClient.invalidateQueries({ queryKey: ["result"] });
      queryClient.invalidateQueries({ queryKey: ["hall"] });
      queryClient.invalidateQueries({ queryKey: ["profile"] });
    },
    onError: (error) => toast.error(error?.message || "Não foi possível recalcular."),
  });

  const finishMutation = useMutation({
    mutationFn: () => setStatus({ data: { editionId: data.edition.id, status: "finished" } }),
    onSuccess: () => {
      toast.success("Edição encerrada — as premiações foram reveladas!");
      queryClient.invalidateQueries({ queryKey: ["admin-awards"] });
      queryClient.invalidateQueries({ queryKey: ["result"] });
      queryClient.invalidateQueries({ queryKey: ["hall"] });
      queryClient.invalidateQueries({ queryKey: ["profile"] });
      queryClient.invalidateQueries({ queryKey: ["members"] });
      queryClient.invalidateQueries({ queryKey: ["home"] });
      queryClient.invalidateQueries({ queryKey: ["ranking"] });
      queryClient.invalidateQueries({ queryKey: ["admin"] });
    },
    onError: (error) => toast.error(error?.message || "Não foi possível encerrar a edição."),
  });

  function handleFinish() {
    const confirmed = window.confirm(
      "Encerrar esta edição e revelar todas as premiações?\n\nOs participantes vão poder ver os premiados, e a cerimônia será liberada no resultado final.",
    );
    if (confirmed) finishMutation.mutate();
  }

  if (isLoading) return <PageLoading label="Carregando premiações..." />;
  if (!data?.edition) return <div className="py-10 text-sm text-white/45">Nenhuma edição encontrada.</div>;

  return (
    <div className="space-y-6 pb-12">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <p className="text-[10px] font-bold uppercase tracking-[0.24em] text-[#E6C97E]/80">Premiações automáticas</p>
          <h1 className="mt-1 font-display text-2xl text-white">Premiações e medalhas</h1>
          <p className="mt-1 text-sm text-white/45">Cálculo automático por edição. Correções de resultado recalculam e revogam o que não for mais válido.</p>
          <p className="mt-2 flex flex-wrap items-center gap-2 text-[10px] uppercase tracking-[0.16em] text-white/35">
            Situação da edição
            <span
              className={cn(
                "rounded-full border px-2 py-0.5 font-bold",
                data.awardsRevealed
                  ? "border-[#10B981]/30 bg-[#10B981]/10 text-[#6EE7B7]"
                  : "border-[#E6C97E]/30 bg-[#E6C97E]/10 text-[#E6C97E]",
              )}
            >
              {STATUS_LABELS[data.edition?.status] || "Em preparação"}
            </span>
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <select
            value={editionId || data.edition.id}
            onChange={(e) => setEditionId(e.target.value || undefined)}
            className="min-h-[40px] rounded-xl border border-white/12 bg-[#0D0F13] px-3 text-sm text-white outline-none"
          >
            {(data.editions || []).map((e) => (
              <option key={e.id} value={e.id}>{e.name}{e.is_current ? " (atual)" : ""}</option>
            ))}
          </select>
          <button
            type="button"
            onClick={() => recalcMutation.mutate()}
            disabled={recalcMutation.isPending}
            className="inline-flex min-h-[40px] items-center gap-2 rounded-xl border border-[#E6C97E]/30 bg-[#E6C97E]/10 px-4 text-[10px] font-bold uppercase tracking-[0.14em] text-[#E6C97E] disabled:opacity-50"
          >
            <RefreshCw className={cn("h-3.5 w-3.5", recalcMutation.isPending && "animate-spin")} />
            Recalcular
          </button>
        </div>
      </div>

      {data.awardsRevealed ? (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[#10B981]/25 bg-[#10B981]/[0.06] p-4">
          <div className="flex items-start gap-3">
            <PartyPopper className="mt-0.5 h-4 w-4 shrink-0 text-[#6EE7B7]" />
            <div>
              <p className="text-[11px] font-bold uppercase tracking-[0.18em] text-[#6EE7B7]">Premiações reveladas</p>
              <p className="mt-1 text-sm text-white/55">
                Esta edição está encerrada. Os participantes já podem ver os premiados no resultado final e no Hall da Fama.
              </p>
              {data.stats && data.stats.decidedCategories < data.stats.totalCategories && (
                <p className="mt-1 text-xs font-medium text-[#FCD34D]">
                  Atenção: {data.stats.totalCategories - data.stats.decidedCategories} categoria(s) ainda sem resultado.
                </p>
              )}
            </div>
          </div>
          <Link
            to="/resultado"
            search={{ edicao: data.edition.id }}
            className="inline-flex min-h-[40px] items-center gap-2 rounded-full border border-[#10B981]/35 bg-[#10B981]/10 px-4 text-[10px] font-bold uppercase tracking-[0.14em] text-[#6EE7B7] transition hover:bg-[#10B981]/15"
          >
            <Eye className="h-3.5 w-3.5" /> Ver cerimônia
          </Link>
        </div>
      ) : (
        <div className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-[#E6C97E]/25 bg-[#E6C97E]/[0.05] p-4">
          <div className="flex items-start gap-3">
            <Lock className="mt-0.5 h-4 w-4 shrink-0 text-[#E6C97E]/85" />
            <div>
              <p className="text-[11px] font-bold uppercase tracking-[0.18em] text-[#E6C97E]/90">Prévia interna</p>
              <p className="mt-1 max-w-2xl text-sm leading-relaxed text-white/55">
                Os participantes só veem os premiados depois que a edição for encerrada. O que está nesta tela é só para
                conferência do administrador.
              </p>
              {data.stats && data.stats.decidedCategories < data.stats.totalCategories && (
                <p className="mt-1 text-xs font-medium text-[#FCD34D]">
                  {data.stats.totalCategories - data.stats.decidedCategories} categoria(s) ainda sem resultado — Encerrar agora
                  deixa o ranking incompleto.
                </p>
              )}
            </div>
          </div>
          <button
            type="button"
            onClick={handleFinish}
            disabled={finishMutation.isPending}
            className="inline-flex min-h-[42px] items-center gap-2 rounded-full bg-[#E6C97E] px-5 text-[10px] font-bold uppercase tracking-[0.14em] text-[#0A0B0F] transition hover:bg-[#F3DEA8] disabled:opacity-50"
          >
            <Lock className="h-3.5 w-3.5" />
            {finishMutation.isPending ? "Encerrando..." : "Encerrar edição e revelar"}
          </button>
        </div>
      )}

      <div className="grid gap-3 sm:grid-cols-4">
        {[
          { label: "Categorias decididas", value: `${data.meta?.cinemaCategories ?? 0} cinema / ${data.stats?.decidedCategories ?? 0} decididas` },
          { label: "Favoritos marcados", value: data.meta?.favoritesMarked ?? 0 },
          { label: "Categorias 4-5 pts", value: data.meta?.highCategories ?? 0 },
          { label: "Logs", value: (data.logs || []).length },
        ].map((item) => (
          <div key={item.label} className="rounded-xl border border-white/10 bg-[#0D0F13]/80 p-3">
            <p className="text-[9px] font-semibold uppercase tracking-[0.18em] text-white/35">{item.label}</p>
            <p className="mt-1 text-sm font-semibold text-white">{item.value}</p>
          </div>
        ))}
      </div>

      <section className="space-y-3">
        <div>
          <h2 className="font-display text-lg font-bold uppercase tracking-wide text-white">Premiações especiais</h2>
          <p className="mt-1 text-sm text-white/45">Ative/desative por edição. Premiações sem dados necessários ficam indisponíveis (ex.: coração partido sem favoritos).</p>
        </div>
        {(data.awards || []).map((award) => (
          <div key={award.key} className="rounded-2xl border border-white/10 bg-[#0D0F13]/60 p-3">
            <div className="mb-3 flex flex-wrap items-center justify-between gap-3">
              <div className="min-w-0">
                <p className="text-[10px] uppercase tracking-[0.16em] text-white/35">Controle</p>
                <p className="text-xs text-white/50">Ativa nesta edição: {award.enabled ? "sim" : "não"} · Disponível: {award.available === false ? "não (faltam dados)" : "sim"}</p>
              </div>
              <button
                type="button"
                onClick={() => toggleMutation.mutate({ editionId: data.edition.id, awardKey: award.key, enabled: !award.enabled })}
                disabled={toggleMutation.isPending}
                className={cn(
                  "inline-flex items-center gap-2 rounded-full border px-3 py-2 text-[10px] font-semibold uppercase tracking-[0.14em]",
                  award.enabled ? "border-[#10B981]/30 bg-[#10B981]/10 text-[#6EE7B7]" : "border-white/12 bg-white/[0.03] text-white/45",
                )}
              >
                {award.enabled ? <ToggleRight className="h-4 w-4" /> : <ToggleLeft className="h-4 w-4" />}
                {award.enabled ? "Ativada" : "Desativada"}
              </button>
            </div>
            <AwardCard award={award} />
            {award.eligible?.length > 0 && (
              <p className="mt-2 text-[10px] text-white/35">
                Elegíveis no cálculo atual: {award.eligible.map((w) => w.name).join(", ")}
              </p>
            )}
          </div>
        ))}
      </section>

      <section className="space-y-3">
        <div>
          <h2 className="font-display text-lg font-bold uppercase tracking-wide text-white">Medalhas</h2>
          <p className="mt-1 text-sm text-white/45">Medalhas são permanentes no perfil. O recálculo revoga medalhas que perderam validade após correção.</p>
        </div>
        <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
          {(data.medals || []).map((medal) => (
            <div key={medal.key} className="rounded-2xl border border-white/10 bg-[#0D0F13]/70 p-4">
              <MedalBadge medal={{ ...medal, unlocked: (medal.winners || []).length > 0, count: (medal.winners || []).length }} />
              <div className="mt-3 border-t border-white/[0.06] pt-3">
                {(medal.winners || []).length ? (
                  <p className="text-[11px] text-white/60">Concedida a: {(medal.winners || []).map((w) => w.name).join(", ")}</p>
                ) : (
                  <p className="text-[11px] text-white/30">Sem vencedores nesta edição.</p>
                )}
                {medal.eligible?.length > 0 && (
                  <p className="mt-1 text-[10px] text-white/35">Elegíveis agora: {medal.eligible.map((w) => w.name).join(", ")}</p>
                )}
              </div>
            </div>
          ))}
        </div>
      </section>

      <section className="space-y-3">
        <div>
          <h2 className="font-display text-lg font-bold uppercase tracking-wide text-white">Histórico de recálculos</h2>
          <p className="mt-1 text-sm text-white/45">Auditoria das concessões e revogações automáticas.</p>
        </div>
        <div className="overflow-hidden rounded-2xl border border-white/10 bg-[#0D0F13]/70">
          {(data.logs || []).length === 0 ? (
            <p className="px-4 py-6 text-sm text-white/40">Nenhum recálculo registrado ainda.</p>
          ) : (
            <ul className="divide-y divide-white/[0.06]">
              {data.logs.map((log) => (
                <li key={log.id} className="flex flex-wrap items-center justify-between gap-3 px-4 py-3">
                  <div>
                    <p className="text-sm text-white/80">{log.summary || "Recálculo"}</p>
                    <p className="mt-0.5 text-[10px] uppercase tracking-[0.14em] text-white/35">
                      {log.reason || "auto"} {log.actor_name ? `· ${log.actor_name}` : ""}
                    </p>
                  </div>
                  <p className="text-[11px] text-white/35">{log.created_date ? new Date(log.created_date).toLocaleString("pt-BR") : ""}</p>
                </li>
              ))}
            </ul>
          )}
        </div>
      </section>

      <div className="rounded-2xl border border-[#00E5FF]/15 bg-[#00E5FF]/[0.04] p-4 text-sm text-white/60">
        <p className="flex items-center gap-2 font-medium text-[#9BEAF2]"><Sparkles className="h-4 w-4" /> Regras importantes</p>
        <ul className="mt-2 list-disc space-y-1 pl-5 text-xs leading-relaxed text-white/50">
          <li>Premiações e medalhas não alteram pontuação do bolão.</li>
          <li>Empates premiam todos os empatados no critério.</li>
          <li>“O Crítico de Cinema” só calcula categorias marcadas como narrativa/direção/atuação.</li>
          <li>“O Coração Partido” só calcula palpites marcados como favorito (marcação manual na cédula).</li>
          <li>“GABARITOU!” só sai quando a edição estiver 100% decidida e o participante acertar todas.</li>
        </ul>
      </div>
    </div>
  );
}
