import { createFileRoute } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { adminGetUsers } from "@/lib/admin-fns";
import PageLoading from "@/components/shared/PageLoading";
import UserManager from "@/components/admin/UserManager";

export const Route = createFileRoute("/_authed/admin/usuarios")({
  component: AdminUsersPage,
});

function AdminUsersPage() {
  const fetchUsers = useServerFn(adminGetUsers);
  const { data, isLoading } = useQuery({
    queryKey: ["admin-users"],
    queryFn: () => fetchUsers({ data: {} }),
  });

  if (isLoading) return <PageLoading label="Carregando usuários..." />;

  return (
    <div className="pb-12">
      <p className="mb-3 text-[11px] uppercase tracking-[0.18em] text-white/35">
        {data?.rows?.length || 0} usuários com acesso ao site
      </p>
      <UserManager rows={data?.rows || []} />
    </div>
  );
}
