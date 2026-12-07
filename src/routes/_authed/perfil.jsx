import { createFileRoute, Link } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { useQuery, useQueryClient, useMutation } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { toast } from "sonner";
import { Upload, Users, Lock } from "lucide-react";
import { getProfile, saveProfile } from "@/lib/server-fns";
import { uploadImage } from "@/lib/uploads";
import PageHeader from "@/components/shared/PageHeader";
import PageLoading from "@/components/shared/PageLoading";
import Avatar from "@/components/shared/Avatar";
import ProfileStats from "@/components/profile/ProfileStats";
import ProfileHistory from "@/components/profile/ProfileHistory";
import MedalBadge from "@/components/awards/MedalBadge";
import AwardCard from "@/components/awards/AwardCard";

export const Route = createFileRoute("/_authed/perfil")({
  component: ProfilePage,
});

function ProfilePage() {
  const queryClient = useQueryClient();
  const fetchProfile = useServerFn(getProfile);
  const save = useServerFn(saveProfile);
  const { data, isLoading } = useQuery({ queryKey: ["profile"], queryFn: () => fetchProfile({ data: {} }) });

  const [name, setName] = useState("");
  const [avatar, setAvatar] = useState("");
  const [uploading, setUploading] = useState(false);

  useEffect(() => {
    if (data?.participant) {
      setName(data.participant.display_name);
      setAvatar(data.participant.avatar_url || "");
    }
  }, [data?.participant?.id]);

  const mutation = useMutation({
    mutationFn: () => save({ data: { displayName: name, avatarUrl: avatar } }),
    onSuccess: () => {
      toast.success("Perfil atualizado");
      queryClient.invalidateQueries({ queryKey: ["profile"] });
      queryClient.invalidateQueries({ queryKey: ["members"] });
      queryClient.invalidateQueries({ queryKey: ["ranking"] });
      queryClient.invalidateQueries({ queryKey: ["home"] });
    },
    onError: (error) => toast.error(error?.message || "Não foi possível salvar"),
  });

  async function handleUpload(event) {
    const file = event.target.files?.[0];
    if (!file) return;
    setUploading(true);
    try {
      const fileUrl = await uploadImage(file);
      setAvatar(fileUrl);
      toast.success("Foto carregada — salve para confirmar");
    } catch {
      toast.error("Não foi possível enviar a foto");
    } finally {
      setUploading(false);
    }
  }

  if (isLoading) return <PageLoading label="Abrindo sua área..." />;

  const since = data?.participant?.since ? new Date(data.participant.since).getFullYear() : null;

  return (
    <div className="mx-auto max-w-5xl px-5 py-8 sm:px-8">
      <PageHeader
        eyebrow="área do participante"
        title="Meu perfil"
        description="Sua identidade no bolão e a trajetória em todas as edições."
        action={
          <Link
            to="/participantes"
            className="inline-flex items-center gap-2 rounded-full border border-white/12 px-4 py-2 text-[10px] font-semibold uppercase tracking-[0.18em] text-white/60 transition hover:border-[#E6C97E]/50 hover:text-white"
          >
            <Users className="h-3.5 w-3.5" /> participantes
          </Link>
        }
      />

      <div className="grid gap-6 lg:grid-cols-[300px_1fr]">
        <section className="rounded-2xl border border-white/10 bg-[#0D0F13]/80 p-5">
          <div className="flex flex-col items-center">
            <Avatar name={name || data?.participant?.display_name} src={avatar} size="xl" />
            <p className="mt-3 text-[11px] text-white/35">{data?.email}</p>
            {since && (
              <p className="mt-1 text-[9px] uppercase tracking-[0.18em] text-white/25">no bolão desde {since}</p>
            )}
          </div>

          <label className="mt-5 block text-[10px] font-semibold uppercase tracking-[0.2em] text-white/40">
            Nome de exibição
          </label>
          <input
            value={name}
            onChange={(event) => setName(event.target.value)}
            maxLength={40}
            className="mt-1.5 min-h-[44px] w-full rounded-lg border border-white/12 bg-white/[0.04] px-3 text-sm text-white outline-none focus:border-[#E6C97E]/60"
          />

          <label className="mt-4 block text-[10px] font-semibold uppercase tracking-[0.2em] text-white/40">
            Foto de perfil
          </label>
          <div className="mt-1.5 flex gap-2">
            <input
              value={avatar}
              onChange={(event) => setAvatar(event.target.value)}
              placeholder="https://..."
              className="min-h-[44px] w-full rounded-lg border border-white/12 bg-white/[0.04] px-3 text-xs text-white outline-none focus:border-[#E6C97E]/60"
            />
            <label className="flex h-11 w-11 shrink-0 cursor-pointer items-center justify-center rounded-lg border border-white/12 text-white/60 hover:border-[#E6C97E]/50 hover:text-white">
              <Upload className="h-4 w-4" />
              <input type="file" accept="image/*" className="hidden" onChange={handleUpload} disabled={uploading} />
            </label>
          </div>

          <button
            type="button"
            onClick={() => mutation.mutate()}
            disabled={mutation.isPending || uploading || name.trim().length < 2}
            className="mt-5 min-h-[44px] w-full rounded-lg bg-[#E6C97E] text-xs font-bold uppercase tracking-[0.18em] text-[#0A0B0F] transition hover:bg-[#F3DEA8] disabled:opacity-40"
          >
            {mutation.isPending ? "Salvando..." : "Salvar perfil"}
          </button>
          <p className="mt-2 text-[10px] leading-relaxed text-white/25">
            A foto é armazenada publicamente — qualquer pessoa com o link pode abri-la.
          </p>

          <div className="mt-5 border-t border-white/[0.06] pt-4">
            <p className="text-[10px] leading-relaxed text-white/30">
              Seu perfil fica visível para todos os participantes do bolão, com o histórico de cada edição.
            </p>
          </div>
        </section>

        <section className="space-y-4">
          <ProfileStats stats={data?.stats} />

          {data?.currentAwardsRevealed === false && (
            <div className="flex items-start gap-3 rounded-2xl border border-[#E6C97E]/20 bg-[#E6C97E]/[0.05] p-4">
              <Lock className="mt-0.5 h-4 w-4 shrink-0 text-[#E6C97E]/80" />
              <p className="text-sm leading-relaxed text-white/50">
                As premiações desta edição estão lacradas e serão reveladas no encerramento.
              </p>
            </div>
          )}

          {(data?.medals || []).length > 0 && (
            <div className="rounded-2xl border border-white/10 bg-[#0D0F13]/80 p-5">
              <div className="mb-3">
                <p className="text-[10px] font-semibold uppercase tracking-[0.26em] text-[#E6C97E]/80">Minhas medalhas</p>
                <p className="mt-1 text-sm text-white/45">Conquistas permanentes do seu perfil.</p>
              </div>
              <div className="grid gap-3 sm:grid-cols-2">
                {data.medals.map((medal) => (
                  <MedalBadge key={medal.key} medal={medal} showEdition />
                ))}
              </div>
            </div>
          )}

          {(data?.specialAwards || []).length > 0 && (
            <div className="rounded-2xl border border-white/10 bg-[#0D0F13]/80 p-5">
              <div className="mb-3">
                <p className="text-[10px] font-semibold uppercase tracking-[0.26em] text-[#E6C97E]/80">Minhas premiações</p>
                <p className="mt-1 text-sm text-white/45">Prêmios especiais recebidos por edição (não valem pontos).</p>
              </div>
              <div className="grid gap-3">
                {data.specialAwards.map((award, index) => (
                  <AwardCard
                    key={`${award.key}-${award.editionId}-${index}`}
                    award={{
                      ...award,
                      enabled: true,
                      available: true,
                      winners: [{ user_id: data?.participant?.id || "me", name: data?.participant?.display_name || "Você", avatar_url: data?.participant?.avatar_url || "", note: `${award.editionName}${award.note ? ` · ${award.note}` : ""}` }],
                    }}
                    compact
                  />
                ))}
              </div>
            </div>
          )}

          <ProfileHistory history={data?.history} picksLabel="Ver meus palpites" isMe />
        </section>
      </div>
    </div>
  );
}