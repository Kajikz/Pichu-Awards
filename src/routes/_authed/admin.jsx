import { createFileRoute, Outlet } from "@tanstack/react-router";
import { ShieldAlert } from "lucide-react";
import { useAuth } from "@/lib/AuthContext";
import PageHeader from "@/components/shared/PageHeader";
import AdminTabs from "@/components/admin/AdminTabs";
import PageLoading from "@/components/shared/PageLoading";

export const Route = createFileRoute("/_authed/admin")({
  component: AdminLayout,
});

function AdminLayout() {
  const { user, isLoadingAuth } = useAuth();

  if (isLoadingAuth) return <PageLoading label="Verificando credenciais..." />;

  if (user?.role !== "admin") {
    return (
      <div className="mx-auto max-w-md px-5 py-24 text-center">
        <ShieldAlert className="mx-auto mb-4 h-8 w-8 text-[#EF4444]" />
        <h1 className="font-display text-xl font-bold uppercase tracking-wide text-white">Acesso restrito</h1>
        <p className="mt-2 text-sm text-white/45">
          Esta área é exclusiva do administrador principal do bolão.
        </p>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-6xl px-5 py-8 sm:px-8">
      <PageHeader
        eyebrow="administração"
        title="Painel do administrador"
        description="Configure a edição, cadastre categorias e lance os vencedores durante a transmissão."
      />
      <AdminTabs />
      <Outlet />
    </div>
  );
}