import { useEffect, useRef, useState } from "react";
import { createFileRoute, Link } from "@tanstack/react-router";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { toast } from "sonner";
import { AlertTriangle, CheckCircle2, EyeOff, Lock, Sparkles } from "lucide-react";
import { getBallot, submitBallot } from "@/lib/server-fns";
import { formatDateTime } from "@/lib/format";
import PageHeader from "@/components/shared/PageHeader";
import PageLoading from "@/components/shared/PageLoading";
import EmptyState from "@/components/shared/EmptyState";
import CategoryBallot from "@/components/ballot/CategoryBallot";
import BallotStatusBar from "@/components/ballot/BallotStatusBar";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";

export const Route = createFileRoute("/_authed/palpites")({
  component: BallotPage,
});

function BallotPage() {
  const queryClient = useQueryClient();
  const fetchBallot = useServerFn(getBallot);
  const submit = useServerFn(submitBallot);

  const { data, isLoading } = useQuery({ queryKey: ["ballot"], queryFn: () => fetchBallot({ data: {} }) });

  const [picks, setPicks] = useState({});
  const [favorites, setFavorites] = useState({});
  const [confirmOpen, setConfirmOpen] = useState(false);
  const initialized = useRef(false);

  useEffect(() => {
    if (initialized.current || !data?.categories) return;
    initialized.current = true;
    const saved = {};
    const fav = {};
    for (const category of data.categories) {
      if (category.myNomineeId) saved[category.id] = category.myNomineeId;
      if (category.myFavorite) fav[category.id] = true;
    }
    setPicks(saved);
    setFavorites(fav);
  }, [data]);

  const mutation = useMutation({
    mutationFn: () =>
      submit({
        data: {
          picks: Object.entries(picks).map(([categoryId, nomineeId]) => ({ categoryId, nomineeId, isFavorite: !!favorites[categoryId] })),
        },
      }),
    onSuccess: () => {
      toast.success("Votação enviada. Boa sorte!");
      setConfirmOpen(false);
      queryClient.invalidateQueries({ queryKey: ["ballot"] });
      queryClient.invalidateQueries({ queryKey: ["home"] });
      queryClient.invalidateQueries({ queryKey: ["members"] });
      queryClient.invalidateQueries({ queryKey: ["profile"] });
      queryClient.invalidateQueries({ queryKey: ["ranking"] });
    },
    onError: (error) => toast.error(error?.message || "Não foi possível enviar sua votação"),
  });

  if (isLoading) return <PageLoading label="Abrindo a cédula..." />;
  if (!data?.edition) {
    return (
      <div className="mx-auto max-w-3xl px-5 py-16">
        <EmptyState
          icon={Sparkles}
          title="Nenhuma edição aberta"
          description="Aguarde o administrador configurar a próxima edição."
        />
      </div>
    );
  }

  const selectedCount = data.categories.filter((category) => picks[category.id]).length;
  const complete = selectedCount === data.total && data.total > 0;

  function handlePick(categoryId, nomineeId) {
    if (!data.canEdit) return;
    setPicks((prev) => ({ ...prev, [categoryId]: nomineeId }));
  }

  function handleFavorite(categoryId) {
    if (!data.canEdit) return;
    setFavorites((prev) => ({ ...prev, [categoryId]: !prev[categoryId] }));
  }

  function openSubmit() {
    if (!complete || mutation.isPending) return;
    setConfirmOpen(true);
  }

  return (
    <div className="mx-auto max-w-6xl px-5 sm:px-8">
      <div className="pt-8">
        <PageHeader
          eyebrow={`${data.edition.name} · ${data.edition.year}`}
          title="Seus palpites"
          description="Escolha um único indicado por categoria. Sua cédula só é registrada quando você encerrar e enviar a votação."
          action={
            <div className="flex flex-col items-end gap-2 text-right">
              <span className="rounded-full border border-white/12 bg-white/[0.04] px-3 py-1 text-[10px] font-semibold uppercase tracking-[0.18em] text-white/50">
                {selectedCount} de {data.total} categorias
              </span>
              {data.phase === "draft" && (
                <span className="inline-flex items-center gap-1.5 text-[10px] uppercase tracking-[0.16em] text-white/35">
                  <Lock className="h-3 w-3" /> A votação ainda não abriu
                </span>
              )}
              {data.phase !== "draft" && !data.revealed && (
                <span className="inline-flex items-center gap-1.5 text-[10px] uppercase tracking-[0.16em] text-white/35">
                  <EyeOff className="h-3 w-3" /> Palpites dos amigos em sigilo até o fim da votação
                </span>
              )}
            </div>
          }
        />
      </div>

      <div className="mb-4 flex flex-wrap gap-2 text-[10px] uppercase tracking-[0.14em]">
        {data.canEdit && !data.submitted && (
          <span className="inline-flex items-center gap-1.5 rounded-full border border-[#F59E0B]/25 bg-[#F59E0B]/10 px-3 py-1 text-[#FCD34D]">
            <EyeOff className="h-3 w-3" /> Envie sua cédula para ver os palpites de quem já enviou
          </span>
        )}
        {data.submitted && (
          <span className="inline-flex items-center gap-1.5 rounded-full border border-[#10B981]/25 bg-[#10B981]/10 px-3 py-1 text-[#6EE7B7]">
            <CheckCircle2 className="h-3 w-3" /> Cédula enviada — você já pode ver os palpites de quem enviou
          </span>
        )}
        {!data.canEdit && !data.submitted && data.revealed && (
          <span className="inline-flex items-center gap-1.5 rounded-full border border-white/10 bg-white/[0.04] px-3 py-1 text-white/50">
            <Lock className="h-3 w-3" /> Votação encerrada
          </span>
        )}
        {data.submitted && (
          <Link
            to="/participantes"
            className="inline-flex items-center gap-1.5 rounded-full border border-[#E6C97E]/25 bg-[#E6C97E]/10 px-3 py-1 text-[#E6C97E] transition hover:bg-[#E6C97E]/15"
          >
            Ver palpites dos participantes →
          </Link>
        )}
      </div>

      <BallotStatusBar
        selected={selectedCount}
        total={data.total}
        canEdit={data.canEdit}
        submitted={data.submitted}
        deadline={data.deadline || data.edition.predictions_deadline}
        phase={data.phase}
        submitting={mutation.isPending}
        onSubmit={openSubmit}
      />

      {data.blocked && (
        <div className="mb-6 flex items-center gap-2 rounded-xl border border-[#EF4444]/40 bg-[#EF4444]/10 px-4 py-3 text-sm text-[#FCA5A5]">
          <Lock className="h-4 w-4" /> Seu acesso ao bolão foi bloqueado pelo administrador.
        </div>
      )}

      {data.submitted && (
        <div className="mb-6 flex items-start gap-2 rounded-xl border border-[#10B981]/35 bg-[#10B981]/10 px-4 py-3 text-sm text-[#6EE7B7]">
          <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" />
          <span>
            Votação enviada{data.submittedAt ? ` em ${formatDateTime(data.submittedAt)}` : ""}. Ela não pode mais ser
            alterada — qualquer mudança só será possível mediante autorização da administração.
          </span>
        </div>
      )}

      {data.canEdit && (
        <div className="mb-6 flex items-start gap-2 rounded-xl border border-[#F59E0B]/35 bg-[#F59E0B]/10 px-4 py-3 text-sm text-[#FCD34D]">
          <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" />
          <span>
            Nada é salvo enquanto você escolhe: a votação é registrada de uma vez ao clicar em{" "}
            <strong className="font-semibold">Encerrar e enviar</strong>, e depois disso não pode ser alterada — mudanças
            apenas com autorização da administração.
          </span>
        </div>
      )}

      {!data.canEdit && !data.blocked && !data.submitted && data.phase !== "draft" && (
        <div className="mb-6 flex items-center gap-2 rounded-xl border border-[#F59E0B]/35 bg-[#F59E0B]/10 px-4 py-3 text-sm text-[#FCD34D]">
          <Lock className="h-4 w-4" /> Os palpites estão encerrados. Suas escolhas ficam guardadas para auditoria.
        </div>
      )}

      {data.phase === "draft" && (
        <div className="mb-6 flex items-center gap-2 rounded-xl border border-white/12 bg-white/[0.03] px-4 py-3 text-sm text-white/55">
          <Lock className="h-4 w-4" /> O administrador está preparando esta edição. As escolhas serão liberadas quando a
          votação abrir.
        </div>
      )}

      <div className="space-y-4 pb-16">
        {data.categories.map((category, index) => (
          <CategoryBallot
            key={category.id}
            index={index}
            category={category}
            canEdit={data.canEdit}
            revealed={data.revealed}
            picked={picks[category.id] || null}
            isFavorite={!!favorites[category.id]}
            onPick={(nomineeId) => handlePick(category.id, nomineeId)}
            onFavorite={() => handleFavorite(category.id)}
          />
        ))}
      </div>

      <AlertDialog open={confirmOpen} onOpenChange={setConfirmOpen}>
        <AlertDialogContent className="border-white/12 bg-[#12141A]">
          <AlertDialogHeader>
            <AlertDialogTitle className="font-display uppercase tracking-wide text-white">
              Tem certeza que deseja enviar?
            </AlertDialogTitle>
            <AlertDialogDescription className="space-y-2 text-white/60">
              <span className="block">
                Confira se todas as categorias estão com o indicado que você realmente quer — este é o seu palpite
                definitivo.
              </span>
              <span className="block">
                Ao clicar em <strong className="text-white/85">Enviar votação</strong>, sua cédula fica registrada e{" "}
                <strong className="text-[#FCD34D]">não poderá mais ser alterada</strong>. Só será possível mudar algo
                mediante autorização da administração.
              </span>
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel className="border-white/15 text-white/70 hover:bg-white/5">Revisar</AlertDialogCancel>
            <AlertDialogAction
              onClick={() => {
                setConfirmOpen(false);
                mutation.mutate();
              }}
              className="bg-[#E6C97E] text-[#0A0B0F] hover:bg-[#F3DEA8]"
            >
              Enviar votação
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
