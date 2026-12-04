import { useState } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { toast } from "sonner";
import { Ban, CheckCircle2, Eye, RotateCcw, Trash2 } from "lucide-react";
import { adminSetParticipant, adminRemoveParticipant } from "@/lib/admin-fns";
import Avatar from "@/components/shared/Avatar";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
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

export default function ParticipantManager({ rows = [], picksByParticipant = new Map() }) {
  const queryClient = useQueryClient();
  const setParticipant = useServerFn(adminSetParticipant);
  const removeParticipant = useServerFn(adminRemoveParticipant);
  const [viewing, setViewing] = useState(null);
  const [pendingRemove, setPendingRemove] = useState(null);

  const refresh = () => {
    queryClient.invalidateQueries({ queryKey: ["admin-participants"] });
    queryClient.invalidateQueries({ queryKey: ["admin-predictions"] });
    queryClient.invalidateQueries({ queryKey: ["ranking"] });
  };

  const blockMutation = useMutation({
    mutationFn: (variables) => setParticipant({ data: variables }),
    onSuccess: () => {
      toast.success("Participante atualizado");
      refresh();
    },
    onError: (error) => toast.error(error?.message || "Erro ao atualizar"),
  });

  const removeMutation = useMutation({
    mutationFn: (row) => removeParticipant({ data: { participantId: row.id, userId: row.user_id } }),
    onSuccess: () => {
      toast.success("Participante removido do bolão");
      refresh();
    },
    onError: (error) => toast.error(error?.message || "Erro ao remover"),
  });

  if (!rows.length) return <p className="text-sm text-white/40">Nenhum participante cadastrado ainda.</p>;

  return (
    <>
      <ul className="space-y-2">
        {rows.map((row) => (
          <li
            key={row.id}
            className="flex flex-wrap items-center gap-3 rounded-xl border border-white/10 bg-[#0D0F13]/80 px-3 py-2.5"
          >
            <span className="w-6 text-center font-display text-sm font-bold text-white/30">{row.position}</span>
            <Avatar name={row.name} src={row.avatar_url} size="sm" />
            <div className="min-w-0 flex-1">
              <p className="truncate text-sm font-semibold text-white">
                {row.name}
                {row.blocked && (
                  <span className="ml-2 rounded-full bg-[#EF4444]/15 px-2 py-0.5 text-[9px] uppercase tracking-widest text-[#EF4444]">
                    bloqueado
                  </span>
                )}
                {row.submitted && (
                  <span className="ml-2 rounded-full bg-[#10B981]/15 px-2 py-0.5 text-[9px] uppercase tracking-widest text-[#10B981]">
                    votação enviada
                  </span>
                )}
              </p>
              <p className="truncate text-[10px] text-white/35">
                {row.email} · {row.picksCount} palpites · {row.points} pts
              </p>
            </div>

            <button
              type="button"
              onClick={() => setViewing(row)}
              className="flex h-9 w-9 items-center justify-center rounded-md text-white/40 hover:bg-white/5 hover:text-white"
              title="Ver palpites"
            >
              <Eye className="h-3.5 w-3.5" />
            </button>
            <button
              type="button"
              onClick={() => blockMutation.mutate({ participantId: row.id, blocked: !row.blocked })}
              className="flex h-9 w-9 items-center justify-center rounded-md text-white/40 hover:bg-white/5 hover:text-[#F59E0B]"
              title={row.blocked ? "Desbloquear" : "Bloquear"}
            >
              {row.blocked ? <CheckCircle2 className="h-3.5 w-3.5" /> : <Ban className="h-3.5 w-3.5" />}
            </button>
            {row.submitted && (
              <button
                type="button"
                onClick={() => blockMutation.mutate({ participantId: row.id, reopen: true })}
                className="flex h-9 w-9 items-center justify-center rounded-md text-white/40 hover:bg-white/5 hover:text-[#E6C97E]"
                title="Reabrir votação"
              >
                <RotateCcw className="h-3.5 w-3.5" />
              </button>
            )}
            <button
              type="button"
              onClick={() => setPendingRemove(row)}
              className="flex h-9 w-9 items-center justify-center rounded-md text-white/40 hover:bg-[#EF4444]/10 hover:text-[#EF4444]"
              title="Remover"
            >
              <Trash2 className="h-3.5 w-3.5" />
            </button>
          </li>
        ))}
      </ul>

      <AlertDialog open={!!pendingRemove} onOpenChange={(open) => !open && setPendingRemove(null)}>
        <AlertDialogContent className="border-white/12 bg-[#12141A]">
          <AlertDialogHeader>
            <AlertDialogTitle className="font-display uppercase tracking-wide text-white">
              Remover participante
            </AlertDialogTitle>
            <AlertDialogDescription className="text-white/60">
              {pendingRemove?.name} sai do bolão e todos os seus palpites serão apagados. Esta ação não pode ser
              desfeita.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel className="border-white/15 text-white/70 hover:bg-white/5">Cancelar</AlertDialogCancel>
            <AlertDialogAction
              onClick={() => {
                removeMutation.mutate(pendingRemove);
                setPendingRemove(null);
              }}
              className="bg-[#EF4444] text-white hover:bg-[#F87171]"
            >
              Remover
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      <Dialog open={!!viewing} onOpenChange={(open) => !open && setViewing(null)}>
        <DialogContent className="max-h-[85vh] overflow-y-auto border-white/12 bg-[#12141A] sm:max-w-lg">
          <DialogHeader>
            <DialogTitle className="font-display uppercase tracking-wide text-white">
              Palpites de {viewing?.name}
            </DialogTitle>
          </DialogHeader>
          <ul className="space-y-1.5">
            {(picksByParticipant.get(viewing?.id) || []).map((pick) => (
              <li key={pick.categoryId} className="flex items-center gap-2 text-xs">
                <span className="min-w-0 flex-1 truncate text-white/45">{pick.categoryName}</span>
                <span className="truncate font-medium text-white/85">{pick.nomineeName || "—"}</span>
                {pick.correct === true && <span className="text-[#10B981]">✓</span>}
                {pick.correct === false && <span className="text-[#EF4444]">✕</span>}
              </li>
            ))}
            {!(picksByParticipant.get(viewing?.id) || []).length && (
              <li className="text-xs text-white/35">Nenhum palpite enviado.</li>
            )}
          </ul>
        </DialogContent>
      </Dialog>
    </>
  );
}