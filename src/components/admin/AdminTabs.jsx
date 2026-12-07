import { Link, useRouterState } from "@tanstack/react-router";
import { cn } from "@/lib/utils";

const TABS = [
  { to: "/admin", label: "Resultados" },
  { to: "/admin/categorias", label: "Categorias" },
  { to: "/admin/participantes", label: "Participantes" },
  { to: "/admin/premiacoes", label: "Premiações" },
  { to: "/admin/usuarios", label: "Usuários" },
  { to: "/admin/acervo", label: "Acervo" },
  { to: "/admin/auditoria", label: "Auditoria" },
];

export default function AdminTabs() {
  const pathname = useRouterState({ select: (state) => state.location.pathname });

  return (
    <nav className="no-scrollbar mb-6 flex gap-1 overflow-x-auto border-b border-white/8 pb-1">
      {TABS.map((tab) => {
        const active = pathname === tab.to;
        return (
          <Link
            key={tab.to}
            to={tab.to}
            className={cn(
              "min-h-[44px] whitespace-nowrap rounded-t-lg px-4 py-2 text-[11px] font-bold uppercase tracking-[0.18em] transition",
              active ? "bg-white/[0.06] text-[#E6C97E]" : "text-white/45 hover:text-white",
            )}
          >
            {tab.label}
          </Link>
        );
      })}
    </nav>
  );
}