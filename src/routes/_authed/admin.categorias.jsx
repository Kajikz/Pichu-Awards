import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { adminGetOverview } from "@/lib/admin-fns";
import PageLoading from "@/components/shared/PageLoading";
import CategoryManager from "@/components/admin/CategoryManager";

export const Route = createFileRoute("/_authed/admin/categorias")({
  component: AdminCategoriesPage,
});

function AdminCategoriesPage() {
  const [editionId, setEditionId] = useState(null);
  const fetchOverview = useServerFn(adminGetOverview);
  const { data, isLoading } = useQuery({
    queryKey: ["admin-overview", editionId || "current"],
    queryFn: () => fetchOverview({ data: { editionId: editionId || undefined } }),
  });

  if (isLoading) return <PageLoading label="Carregando categorias..." />;

  const editions = data?.editions || [];

  return (
    <div className="pb-12">
      <div className="mb-4 flex flex-wrap items-end justify-between gap-3">
        <div>
          <p className="text-[9px] uppercase tracking-[0.3em] text-[#D9BE7C]/70">edição em edição</p>
          <h1 className="mt-1 font-display text-2xl text-white">Categorias e indicados</h1>
          <p className="mt-1 text-[11px] text-white/35">
            Edite quando quiser. Cada edição guarda as suas próprias categorias, indicados e resultados.
          </p>
        </div>
        <select
          value={editionId || data?.edition?.id || ""}
          onChange={(event) => setEditionId(event.target.value)}
          className="min-h-[40px] rounded-lg border border-white/12 bg-[#12141A] px-3 text-xs text-white outline-none"
        >
          {editions.map((item) => (
            <option key={item.id} value={item.id}>
              {item.name} · {item.year}
              {item.is_current ? " (atual)" : ""}
            </option>
          ))}
        </select>
      </div>

      <CategoryManager edition={data?.edition} categories={data?.categories || []} />
    </div>
  );
}