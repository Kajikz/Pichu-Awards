import { createFileRoute } from "@tanstack/react-router";
import { useMemo } from "react";
import { useQuery } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { adminGetParticipants, adminGetPredictions } from "@/lib/admin-fns";
import PageLoading from "@/components/shared/PageLoading";
import ParticipantManager from "@/components/admin/ParticipantManager";

export const Route = createFileRoute("/_authed/admin/participantes")({
  component: AdminParticipantsPage,
});

function AdminParticipantsPage() {
  const fetchParticipants = useServerFn(adminGetParticipants);
  const fetchPredictions = useServerFn(adminGetPredictions);

  const { data, isLoading } = useQuery({
    queryKey: ["admin-participants"],
    queryFn: () => fetchParticipants({ data: {} }),
  });
  const { data: predictions } = useQuery({
    queryKey: ["admin-predictions"],
    queryFn: () => fetchPredictions({ data: {} }),
  });

  const picksByParticipant = useMemo(() => {
    const map = new Map();
    (predictions?.rows || []).forEach((row) => map.set(row.participantId, row.picks));
    return map;
  }, [predictions]);

  if (isLoading) return <PageLoading label="Carregando participantes..." />;

  return (
    <div className="pb-12">
      <p className="mb-3 text-[11px] uppercase tracking-[0.18em] text-white/35">
        {data?.rows?.length || 0} participantes · {data?.editionName || "sem edição"}
      </p>
      <ParticipantManager rows={data?.rows || []} picksByParticipant={picksByParticipant} />
    </div>
  );
}