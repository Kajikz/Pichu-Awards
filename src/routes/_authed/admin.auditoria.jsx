import { createFileRoute } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { adminGetAudit } from "@/lib/admin-fns";
import PageLoading from "@/components/shared/PageLoading";
import AuditList from "@/components/admin/AuditList";

export const Route = createFileRoute("/_authed/admin/auditoria")({
  component: AdminAuditPage,
});

function AdminAuditPage() {
  const fetchAudit = useServerFn(adminGetAudit);
  const { data, isLoading } = useQuery({ queryKey: ["admin-audit"], queryFn: () => fetchAudit({ data: {} }) });

  if (isLoading) return <PageLoading label="Abrindo o histórico..." />;

  return (
    <div className="pb-12">
      <p className="mb-3 text-[11px] uppercase tracking-[0.18em] text-white/35">
        Cada resultado lançado ou corrigido fica registrado aqui.
      </p>
      <AuditList logs={data?.logs || []} />
    </div>
  );
}