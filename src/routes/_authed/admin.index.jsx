import { createFileRoute, Link } from "@tanstack/react-router";
import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { CalendarClock, LayoutGrid, Radio, Users } from "lucide-react";
import { adminGetOverview } from "@/lib/admin-fns";
import { getMembers } from "@/lib/server-fns";
import { formatDateTime } from "@/lib/format";
import { PHASE_LABELS, STATUS_LABELS, normalizeEditionStatus } from "@/lib/scoring";
import PageLoading from "@/components/shared/PageLoading";
import EmptyState from "@/components/shared/EmptyState";
import EditionForm from "@/components/admin/EditionForm";
import ResultLauncher from "@/components/admin/ResultLauncher";

export const Route = createFileRoute("/_authed/admin/")({
  component: AdminDashboard,
});

function AdminDashboard() {
  const [editionId, setEditionId] = useState(undefined);
  const getOverview = useServerFn(adminGetOverview);
  const fetchMembers = useServerFn(getMembers);

  const { data, isLoading, refetch } = useQuery({
    queryKey: ["admin-overview", editionId || "current"],
    queryFn: () => getOverview({ data: { editionId } }),
  });

  const { data: membersData } = useQuery({
    queryKey: ["admin-members-summary", data?.edition?.id],
    queryFn: () => fetchMembers({ data: {} }),
    enabled: !!data?.edition?.id,
  });

  if (isLoading) return <PageLoading label="Carregando painel..." />;

  const stats = data?.stats || {};
  const members = membersData?.members || [];
  const submitted = members.filter((member) => member.submitted).length;
  const pending = members.filter((member) => !member.submitted);
  const status = normalizeEditionStatus(data?.edition?.status);
  const statusLabel = STATUS_LABELS[status] || PHASE_LABELS[data?.phase] || "—";

  return (
    <div className="space-y-6">
      <section className="rounded-2xl border border-[#E6C97E]/20 bg-[#E6C97E]/[0.05] p-5">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <p className="text-[10px] font-semibold uppercase tracking-[0.24em] text-[#E6C97E]/80">
              Controle da edição
            </p>
            <h2 className="mt-1 font-display text-xl font-bold uppercase tracking-wide text-white">
              {data?.edition?.name || "Sem edição"}
            </h2>
            <p className="mt-2 max-w-2xl text-sm leading-relaxed text-white/50">
              A situação abaixo controla o que o público vê e se os palpites estão abertos. As datas são apenas agenda.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <span className="rounded-full border border-[#E6C97E]/30 bg-[#E6C97E]/10 px-3 py-1 text-[10px] font-semibold uppercase tracking-[0.16em] text-[#E6C97E]">
              {statusLabel}
            </span>
            <span className="rounded-full border border-white/10 bg-white/[0.03] px-3 py-1 text-[10px] font-semibold uppercase tracking-[0.16em] text-white/45">
              fase: {PHASE_LABELS[data?.phase] || "—"}
            </span>
          </div>
        </div>

        <div className="mt-4 grid gap-3 sm:grid-cols-3">
          <div className="rounded-xl border border-white/10 bg-[#0A0B0F]/40 p-4">
            <p className="flex items-center gap-2 text-[10px] font-semibold uppercase tracking-[0.18em] text-white/45">
              <CalendarClock className="h-3.5 w-3.5 text-[#E6C97E]" /> Prazo dos palpites
            </p>
            <p className="mt-2 text-sm text-white">{formatDateTime(data?.edition?.predictions_deadline)}</p>
          </div>
          <div className="rounded-xl border border-white/10 bg-[#0A0B0F]/40 p-4">
            <p className="flex items-center gap-2 text-[10px] font-semibold uppercase tracking-[0.18em] text-white/45">
              <Radio className="h-3.5 w-3.5 text-[#10B981]" /> Início da cerimônia
            </p>
            <p className="mt-2 text-sm text-white">{formatDateTime(data?.edition?.event_datetime)}</p>
          </div>
          <div className="rounded-xl border border-white/10 bg-[#0A0B0F]/40 p-4">
            <p className="flex items-center gap-2 text-[10px] font-semibold uppercase tracking-[0.18em] text-white/45">
              <Users className="h-3.5 w-3.5 text-[#00E5FF]" /> Cédulas enviadas
            </p>
            <p className="mt-2 font-display text-2xl font-bold text-white">
              {submitted}
              <span className="text-white/35">/{members.length || stats.participants || 0}</span>
            </p>
          </div>
        </div>

        {pending.length > 0 && (
          <p className="mt-4 text-xs leading-relaxed text-[#FCD34D]/85">
            Falta(m) {pending.length}: {pending.slice(0, 8).map((member) => member.name).join(", ")}
            {pending.length > 8 ? ` e mais ${pending.length - 8}` : ""}.
          </p>
        )}
      </section>

      <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
        {[
          { label: "Participantes", value: stats.participants ?? 0 },
          { label: "Categorias", value: stats.total ?? 0 },
          { label: "Anunciadas", value: `${stats.announced ?? 0}/${stats.total ?? 0}` },
          { label: "Palpites", value: stats.predictions ?? 0 },
        ].map((item) => (
          <div key={item.label} className="rounded-xl border border-white/10 bg-[#0D0F13]/80 p-3">
            <p className="text-[9px] font-semibold uppercase tracking-[0.2em] text-white/35">{item.label}</p>
            <p className="mt-1 font-display text-2xl font-bold text-white">{item.value}</p>
          </div>
        ))}
      </div>

      <EditionForm
        editions={data?.editions || []}
        edition={data?.edition}
        onSelect={(id) => setEditionId(id || undefined)}
        onSaved={(id) => {
          setEditionId(id || undefined);
          refetch();
        }}
      />

      <ResultLauncher categories={data?.categories || []} onChanged={refetch} />

      {!data?.edition && (
        <EmptyState
          icon={LayoutGrid}
          title="Nenhuma edição ainda"
          description="Crie a primeira edição para cadastrar categorias, indicados e abrir os palpites."
        />
      )}

      {data?.edition && (
        <div className="flex flex-wrap gap-2">
          <Link
            to="/admin/categorias"
            className="inline-flex min-h-[40px] items-center gap-2 rounded-lg border border-white/10 bg-white/[0.03] px-4 text-xs text-white/70 hover:bg-white/[0.06]"
          >
            <LayoutGrid className="h-4 w-4" /> Gerenciar categorias
          </Link>
          <Link
            to="/admin/participantes"
            className="inline-flex min-h-[40px] items-center gap-2 rounded-lg border border-white/10 bg-white/[0.03] px-4 text-xs text-white/70 hover:bg-white/[0.06]"
          >
            <Users className="h-4 w-4" /> Participantes
          </Link>
        </div>
      )}
    </div>
  );
}
