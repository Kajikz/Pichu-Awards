import { useState } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { toast } from "sonner";
import { Mail, Shield, UserX } from "lucide-react";
import { adminDeleteUser } from "@/lib/admin-fns";
import Avatar from "@/components/shared/Avatar";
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

function formatDate(value) {
  if (!value) return "—";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "—";
  return date.toLocaleDateString("pt-BR", { day: "2-digit", month: "2-digit", year: "numeric" });
}

export default function UserManager({ rows = [] }) {
  const queryClient = useQueryClient();
  const deleteUser = useServerFn(adminDeleteUser);
  const [pendingDelete, setPendingDelete] = useState(null);

  const refresh = () => {
    queryClient.invalidateQueries({ queryKey: ["admin-users"] });
    queryClient.invalidateQueries({ queryKey: ["admin-participants"] });
    queryClient.invalidateQueries({ queryKey: ["admin-predictions"] });
    queryClient.invalidateQueries({ queryKey: ["members"] });
    queryClient.invalidateQueries({ queryKey: ["ranking"] });
    queryClient.invalidateQueries({ queryKey: ["home"] });
  };

  const removeMutation = useMutation({
    mutationFn: (row) => deleteUser({ data: { userId: row.id } }),
    onSuccess: () => {
      toast.success("Usuário excluído");
      refresh();
    },
    onError: (error) => toast.error(error?.message || "Erro ao excluir usuário"),
  });

  if (!rows.length) return <p className="text-sm text-white/40">Nenhum usuário cadastrado.</p>;

  return (
    <>
      <ul className="space-y-2">
        {rows.map((row) => {
          const canDelete = !row.isMe && row.role !== "admin";
          return (
            <li
              key={row.id}
              className="flex flex-wrap items-center gap-3 rounded-xl border border-white/10 bg-[#0D0F13]/80 px-3 py-2.5"
            >
              <Avatar name={row.name} src="" size="sm" />
              <div className="min-w-0 flex-1">
                <p className="truncate text-sm font-semibold text-white">
                  {row.name}
                  {row.isMe && (
                    <span className="ml-2 rounded-full bg-[#00E5FF]/12 px-2 py-0.5 text-[9px] uppercase tracking-widest text-[#00E5FF]">
                      você
                    </span>
                  )}
                  {row.role === "admin" && (
                    <span className="ml-2 inline-flex items-center gap-1 rounded-full bg-[#E6C97E]/12 px-2 py-0.5 text-[9px] uppercase tracking-widest text-[#E6C97E]">
                      <Shield className="h-2.5 w-2.5" /> admin
                    </span>
                  )}
                  {row.blocked && (
                    <span className="ml-2 rounded-full bg-[#EF4444]/15 px-2 py-0.5 text-[9px] uppercase tracking-widest text-[#EF4444]">
                      bloqueado
                    </span>
                  )}
                </p>
                <p className="truncate text-[10px] text-white/35">
                  <span className="inline-flex items-center gap-1">
                    <Mail className="inline h-3 w-3" /> {row.email || "sem e-mail"}
                  </span>
                  {" · "}criado em {formatDate(row.createdAt)}
                  {" · "}
                  {row.hasParticipant ? "tem perfil no bolão" : "sem perfil no bolão"}
                </p>
              </div>

              <button
                type="button"
                disabled={!canDelete || removeMutation.isPending}
                onClick={() => setPendingDelete(row)}
                className="flex h-9 items-center gap-1.5 rounded-md border border-white/10 px-3 text-[10px] font-semibold uppercase tracking-[0.12em] text-white/45 transition hover:border-[#EF4444]/30 hover:bg-[#EF4444]/10 hover:text-[#EF4444] disabled:cursor-not-allowed disabled:opacity-35 disabled:hover:border-white/10 disabled:hover:bg-transparent disabled:hover:text-white/45"
                title={canDelete ? "Excluir conta" : row.isMe ? "Você não pode excluir a própria conta" : "Contas admin não podem ser excluídas"}
              >
                <UserX className="h-3.5 w-3.5" />
                Excluir
              </button>
            </li>
          );
        })}
      </ul>

      <AlertDialog open={!!pendingDelete} onOpenChange={(open) => !open && setPendingDelete(null)}>
        <AlertDialogContent className="border-white/12 bg-[#12141A]">
          <AlertDialogHeader>
            <AlertDialogTitle className="font-display uppercase tracking-wide text-white">
              Excluir usuário
            </AlertDialogTitle>
            <AlertDialogDescription className="text-white/60">
              Isso vai excluir a conta de <span className="text-white">{pendingDelete?.name}</span> ({pendingDelete?.email || "sem e-mail"}).
              O acesso ao site, perfil do bolão, palpites e sessões serão removidos. Esta ação não pode ser desfeita.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel className="border-white/15 text-white/70 hover:bg-white/5">Cancelar</AlertDialogCancel>
            <AlertDialogAction
              onClick={() => {
                if (pendingDelete) removeMutation.mutate(pendingDelete);
                setPendingDelete(null);
              }}
              className="bg-[#EF4444] text-white hover:bg-[#F87171]"
            >
              Excluir conta
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  );
}
