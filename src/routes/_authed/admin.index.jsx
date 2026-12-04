import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { adminGetOverview } from "@/lib/admin-fns";
import PageLoading from "@/components/shared/PageLoading";
import EditionForm from "@/components/admin/EditionForm";
import ResultLauncher from "@/components/admin/ResultLauncher";
import { PHASE_LABELS } from "@/lib/scoring";

export const Route = createFileRoute("/_authed/admin/")({
  component: AdminResultsPage,
});

function AdminResultsPage() {
  const [editionId, setEditionId] = useState(null);
  const fetchOverview = useServerFn(adminGetOverview);
  const { data, isLoading, refetch } = useQuery({
    queryKey: ["admin-overview", editionId || "current"],
    queryFn: () => fetchOverview({ data: { editionId: editionId || undefined } }),
  });

  if (isLoading) return <PageLoading label="Carregando painel..." />;

  const stats = data?.stats;

  return (
    <div className="space-y-4 pb-12">
      <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
        {[
          { label: "Participantes", value: stats?.participants ?? 0 },
          { label: "Categorias", value: stats?.total ?? 0 },
          { label: "Anunciadas", value: `${stats?.announced ?? 0}/${stats?.total ?? 0}` },
          { label: "Palpites", value: stats?.predictions ?? 0 },
        ].map((item) => (
          <div key={item.label} className="rounded-xl border border-white/10 bg-white/[0.02] px-3 py-3">
            <p className="text-[9px] uppercase tracking-[0.2em] text-white/35">{item.label}</p>
            <p className="mt-1 font-display text-xl font-bold text-white">{item.value}</p>
          </div>
        ))}
      </div>

      {data?.edition && (
        <p className="text-[11px] uppercase tracking-[0.18em] text-white/35">
          Situação: <span className="text-[#E6C97E]">{PHASE_LABELS[data.phase]}</span>
        </p>
      )}

      <EditionForm
        editions={data?.editions || []}
        edition={data?.edition}
        onSelect={(id) => setEditionId(id)}
        onSaved={(id) => {
          if (id) setEditionId(id);
          refetch();
        }}
      />

      <ResultLauncher categories={data?.categories || []} onChanged={refetch} />
    </div>
  );
}