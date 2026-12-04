import { createFileRoute } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { Users } from "lucide-react";
import { getMembers } from "@/lib/server-fns";
import PageHeader from "@/components/shared/PageHeader";
import PageLoading from "@/components/shared/PageLoading";
import EmptyState from "@/components/shared/EmptyState";
import MemberCard from "@/components/profile/MemberCard";

export const Route = createFileRoute("/_authed/participantes/")({
  component: MembersPage,
});

function MembersPage() {
  const fetchMembers = useServerFn(getMembers);
  const { data, isLoading } = useQuery({ queryKey: ["members"], queryFn: () => fetchMembers({ data: {} }) });

  if (isLoading) return <PageLoading label="Reunindo os participantes..." />;

  const members = data?.members || [];

  return (
    <div className="mx-auto max-w-5xl px-5 py-8 sm:px-8">
      <PageHeader
        eyebrow="quem está no jogo"
        title="Participantes"
        description="Todos os amigos registrados no bolão. Abra um perfil para acompanhar a trajetória em cada edição, a posição atual e os palpites já liberados."
        action={
          <span className="rounded-full border border-white/12 bg-white/[0.04] px-3 py-1.5 text-[10px] font-semibold uppercase tracking-[0.18em] text-white/50">
            {members.length} {members.length === 1 ? "participante" : "participantes"}
          </span>
        }
      />

      {members.length === 0 ? (
        <EmptyState
          icon={Users}
          title="Ninguém na mesa ainda"
          description="Assim que os amigos entrarem no bolão, os perfis aparecem aqui."
        />
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {members.map((member) => (
            <MemberCard key={member.userId} member={member} />
          ))}
        </div>
      )}
    </div>
  );
}