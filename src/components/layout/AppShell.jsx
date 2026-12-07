import { Link, useRouterState } from "@tanstack/react-router";
import { Home, ListChecks, Radio, Trophy, History, Users, ShieldCheck, User, LogOut, Sparkles } from "lucide-react";
import { useAuth } from "@/lib/AuthContext";
import { cn } from "@/lib/utils";

const NAV = [
  { to: "/", label: "Início", icon: Home },
  { to: "/palpites", label: "Palpites", icon: ListChecks },
  { to: "/ao-vivo", label: "Ao vivo", icon: Radio },
  { to: "/ranking", label: "Ranking", icon: Trophy },
  { to: "/hall-da-fama", label: "Hall", icon: Sparkles },
  { to: "/participantes", label: "Membros", icon: Users },
  { to: "/historico", label: "Histórico", icon: History },
];

export default function AppShell({ children }) {
  const { user, logout } = useAuth();
  const pathname = useRouterState({ select: (s) => s.location.pathname });
  const isAdmin = user?.role === "admin";

  return (
    <div className="min-h-screen bg-[#08090B]">
      <header className="sticky top-0 z-40 border-b border-white/[0.06] bg-[#08090B]/85 backdrop-blur-xl">
        <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-4 px-4 sm:px-6">
          <Link to="/" className="group flex items-center gap-3">
            <span className="grid h-9 w-9 place-items-center rounded-full border border-[#E6C97E]/35 bg-gradient-to-b from-[#191510] to-[#0B0C0F] transition group-hover:border-[#E6C97E]/70">
              <Trophy className="h-[15px] w-[15px] text-[#E6C97E]" />
            </span>
            <span className="flex flex-col leading-none">
              <span className="font-display text-[19px] leading-none text-white">Pichu</span>
              <span className="mt-1 text-[8px] font-semibold uppercase leading-none tracking-[0.44em] text-[#D9BE7C]">
                Awards
              </span>
            </span>
          </Link>

          <nav className="hidden items-center gap-1 md:flex">
            {NAV.map((item) => {
              const active = item.to === "/" ? pathname === "/" : pathname.startsWith(item.to);
              return (
                <Link
                  key={item.to}
                  to={item.to}
                  className={cn(
                    "relative rounded-full px-3.5 py-2 text-[11px] font-medium uppercase tracking-[0.18em] transition",
                    active ? "text-white" : "text-white/45 hover:text-white/80",
                  )}
                >
                  {item.label}
                  {active && (
                    <span className="absolute inset-x-4 -bottom-[1px] h-px gold-rule" aria-hidden="true" />
                  )}
                </Link>
              );
            })}
          </nav>

          <div className="flex items-center gap-1.5">
            {isAdmin && (
              <Link
                to="/admin"
                className="flex h-10 w-10 items-center justify-center rounded-full text-[#E6C97E]/80 transition hover:bg-[#E6C97E]/10 hover:text-[#E6C97E]"
                title="Painel administrativo"
              >
                <ShieldCheck className="h-[18px] w-[18px]" />
              </Link>
            )}
            <Link
              to="/perfil"
              className="flex h-10 w-10 items-center justify-center rounded-full border border-white/10 bg-white/[0.03] text-white/70 transition hover:border-[#E6C97E]/45 hover:text-white"
              title="Meu perfil"
            >
              <User className="h-[17px] w-[17px]" />
            </Link>
            <button
              type="button"
              onClick={() => logout()}
              className="flex h-10 w-10 items-center justify-center rounded-full text-white/35 transition hover:bg-white/5 hover:text-white"
              title="Sair"
            >
              <LogOut className="h-[17px] w-[17px]" />
            </button>
          </div>
        </div>
      </header>

      <main className="pb-24 md:pb-10">{children}</main>

      <nav className="fixed inset-x-0 bottom-0 z-40 border-t border-white/[0.07] bg-[#08090B]/95 backdrop-blur-xl md:hidden">
        <div className="grid grid-cols-7">
          {NAV.map((item) => {
            const active = item.to === "/" ? pathname === "/" : pathname.startsWith(item.to);
            const Icon = item.icon;
            return (
              <Link
                key={item.to}
                to={item.to}
                className={cn(
                  "relative flex min-h-[62px] flex-col items-center justify-center gap-1 text-[8px] font-medium uppercase tracking-[0.1em] transition",
                  active ? "text-[#E6C97E]" : "text-white/40",
                )}
              >
                {active && <span className="absolute inset-x-5 top-0 h-px gold-rule" aria-hidden="true" />}
                <Icon className="h-[19px] w-[19px]" />
                {item.label}
              </Link>
            );
          })}
        </div>
      </nav>
    </div>
  );
}