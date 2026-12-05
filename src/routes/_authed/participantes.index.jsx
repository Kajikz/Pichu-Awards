import { createFileRoute } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { CheckCircle2, Clock3, Eye, Users } from "lucide-react";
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
  const submitted = members.filter((member) => member.submitted).length;
  const viewerSubmitted = !!data?.viewerSubmitted;
  const deadlinePassed = !!data?.deadlinePassed;

  return (
    <div className="mx-auto max-w-5xl px-5 py-8 sm:px-8">
      <PageHeader
        eyebrow="quem está no jogo"
        title="Participantes"
        description="Veja quem já enviou os palpites e abra o perfil para conferir as escolhas. Palpites ficam visíveis para quem enviou; após o prazo, tudo é liberado."
        action={
          <span className="rounded-full border border-white/12 bg-white/[0.04] px-3 py-1.5 text-[10px] font-semibold uppercase tracking-[0.18em] text-white/50">
            {members.length} {members.length === 1 ? "participante" : "participantes"}
          </span>
        }
      />

      <div className="mb-6 grid gap-3 sm:grid-cols-3">
        <div className="rounded-xl border border-white/10 bg-white/[0.03] px-4 py-3">
          <p className="flex items-center gap-2 text-[10px] font-semibold uppercase tracking-[0.18em] text-white/45">
            <CheckCircle2 className="h-3.5 w-3.5 text-[#10B981]" /> Cédulas enviadas
          </p>
          <p className="mt-2 font-display text-2xl font-bold text-white">
            {submitted}
            <span className="text-white/35">/{members.length}</span>
          </p>
        </div>
        <div className="rounded-xl border border-white/10 bg-white/[0.03] px-4 py-3">
          <p className="flex items-center gap-2 text-[10px] font-semibold uppercase tracking-[0.18em] text-white/45">
            <Clock3 className="h-3.5 w-3.5 text-[#FCD34D]" /> Pendentes
          </p>
          <p className="mt-2 font-display text-2xl font-bold text-white">{Math.max(0, members.length - submitted)}</p>
        </div>
        <div className="rounded-xl border border-white/10 bg-white/[0.03] px-4 py-3">
          <p className="flex items-center gap-2 text-[10px] font-semibold uppercase tracking-[0.18em] text-white/45">
            <Eye className="h-3.5 w-3.5 text-[#E6C97E]" /> Visibilidade
          </p>
          <p className="mt-2 text-sm text-white/70">
            {deadlinePassed
              ? "Prazo encerrado: liberado"
              : viewerSubmitted
                ? "Você enviou: pode ver quem já enviou"
                : "Envie seus palpites para ver as escolhas"}
          </p>
        </div>
      </div>

      {members.length === 0 ? (
        <EmptyState
          icon={Users}
          title="Ninguém na mesa ainda"
          description="Assim que os amigos entrarem no bolão, os perfis aparecem aqui."
        />
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {members.map((member) => (
            <MemberCard key={member.userId} member={member} deadlinePassed={deadlinePassed} />
          ))}
        </div>
      )}
    </div>
  );
}
