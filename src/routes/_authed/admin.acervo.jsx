import { createFileRoute } from "@tanstack/react-router";
import ArchiveManager from "@/components/admin/ArchiveManager";

export const Route = createFileRoute("/_authed/admin/acervo")({
  component: AdminArchivePage,
});

function AdminArchivePage() {
  return (
    <div className="pb-12">
      <div className="mb-4">
        <p className="text-[9px] uppercase tracking-[0.3em] text-[#D9BE7C]/70">antes do site</p>
        <h1 className="mt-1 font-display text-2xl text-white">Acervo das sessões antigas</h1>
        <p className="mt-1 text-[11px] text-white/35">
          Registre só o campeão e a pontuação final de cada amigo — sem categorias, indicados ou palpites.
        </p>
      </div>
      <ArchiveManager />
    </div>
  );
}