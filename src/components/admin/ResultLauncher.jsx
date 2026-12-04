import { useState } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { toast } from "sonner";
import { Check, Trash2, Zap } from "lucide-react";
import { adminSetWinner } from "@/lib/admin-fns";
import GameCover from "@/components/shared/GameCover";
import { cn } from "@/lib/utils";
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

export default function ResultLauncher({ categories = [], onChanged }) {
  const queryClient = useQueryClient();
  const save = useServerFn(adminSetWinner);
  const [selectedId, setSelectedId] = useState(null);
  const [pending, setPending] = useState(null);

  const nextPending = categories.find((category) => !category.winner_nominee_id);
  const active = categories.find((category) => category.id === selectedId) || nextPending || categories[0] || null;

  const mutation = useMutation({
    mutationFn: (variables) => save({ data: variables }),
    onSuccess: () => {
      setPending(null);
      toast.success("Resultado registrado e ranking recalculado");
      queryClient.invalidateQueries({ queryKey: ["admin-overview"] });
      queryClient.invalidateQueries({ queryKey: ["home"] });
      queryClient.invalidateQueries({ queryKey: ["ranking"] });
      queryClient.invalidateQueries({ queryKey: ["live"] });
      queryClient.invalidateQueries({ queryKey: ["ballot"] });
      onChanged?.();
    },
    onError: (error) => toast.error(error?.message || "Não foi possível registrar o resultado"),
  });

  if (!categories.length) {
    return (
      <section className="rounded-2xl border border-dashed border-white/12 p-6 text-sm text-white/40">
        Cadastre as categorias e os indicados antes de lançar resultados.
      </section>
    );
  }

  return (
    <section className="rounded-2xl border border-white/10 bg-[#0D0F13]/80 p-5">
      <div className="mb-4 flex items-center justify-between">
        <h2 className="flex items-center gap-2 font-display text-base font-bold uppercase tracking-wide text-white">
          <Zap className="h-4 w-4 text-[#E6C97E]" /> Lançar vencedor
        </h2>
        <span className="text-[10px] uppercase tracking-[0.18em] text-white/35">
          {categories.filter((c) => c.winner_nominee_id).length}/{categories.length} anunciadas
        </span>
      </div>

      <div className="grid gap-4 lg:grid-cols-[240px_1fr]">
        <div className="max-h-[380px] space-y-1 overflow-y-auto pr-1">
          {categories.map((category) => (
            <button
              key={category.id}
              type="button"
              onClick={() => setSelectedId(category.id)}
              className={cn(
                "flex w-full items-center gap-2 rounded-lg px-2.5 py-2 text-left text-xs transition",
                active?.id === category.id ? "bg-[#E6C97E]/10 text-white" : "text-white/50 hover:bg-white/5",
              )}
            >
              <span
                className={cn(
                  "flex h-4 w-4 shrink-0 items-center justify-center rounded-full border",
                  category.winner_nominee_id
                    ? "border-[#10B981] bg-[#10B981] text-[#05110C]"
                    : "border-white/20",
                )}
              >
                {category.winner_nominee_id && <Check className="h-2.5 w-2.5" strokeWidth={4} />}
              </span>
              <span className="min-w-0 flex-1 truncate">{category.name}</span>
              <span className="text-[10px] text-white/25">{category.points}pt</span>
            </button>
          ))}
        </div>

        <div>
          {active && (
            <>
              <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
                <h3 className="font-display text-sm font-bold uppercase tracking-wide text-white">{active.name}</h3>
                {active.winner_nominee_id && (
                  <button
                    type="button"
                    onClick={() => mutation.mutate({ categoryId: active.id, nomineeId: null })}
                    className="inline-flex items-center gap-1 text-[10px] font-semibold uppercase tracking-[0.14em] text-[#EF4444] hover:text-[#F87171]"
                  >
                    <Trash2 className="h-3 w-3" /> remover vencedor
                  </button>
                )}
              </div>

              <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
                {active.nominees.map((nominee) => {
                  const isWinner = active.winner_nominee_id === nominee.id;
                  return (
                    <button
                      key={nominee.id}
                      type="button"
                      onClick={() => setPending({ category: active, nominee })}
                      className={cn(
                        "group overflow-hidden rounded-lg border text-left transition",
                        isWinner ? "border-[#E6C97E]/70" : "border-white/10 hover:border-[#10B981]/60",
                      )}
                    >
                      <GameCover name={nominee.name} imageUrl={nominee.image_url} className="aspect-square">
                        {isWinner && (
                          <span className="absolute right-1.5 top-1.5 flex h-5 w-5 items-center justify-center rounded-full bg-[#E6C97E] text-[#0A0B0F]">
                            <Check className="h-3 w-3" strokeWidth={4} />
                          </span>
                        )}
                        <p className="absolute inset-x-0 bottom-0 line-clamp-2 p-2 text-[11px] font-semibold leading-tight text-white">
                          {nominee.name}
                        </p>
                      </GameCover>
                    </button>
                  );
                })}
              </div>

              {!active.nominees.length && (
                <p className="text-xs text-white/40">Esta categoria ainda não tem indicados.</p>
              )}

              <p className="mt-3 text-[11px] text-white/30">
                Toque no indicado vencedor e confirme. A pontuação e o ranking são recalculados na hora.
              </p>
            </>
          )}
        </div>
      </div>

      <AlertDialog open={!!pending} onOpenChange={(open) => !open && setPending(null)}>
        <AlertDialogContent className="border-white/12 bg-[#12141A]">
          <AlertDialogHeader>
            <AlertDialogTitle className="font-display uppercase tracking-wide text-white">
              Confirmar resultado
            </AlertDialogTitle>
            <AlertDialogDescription className="text-white/60">
              <span className="text-white">{pending?.nominee?.name}</span> é o vencedor oficial de{" "}
              <span className="text-white">{pending?.category?.name}</span>?
              {pending?.category?.winner_nominee_id && " O resultado anterior será substituído e os pontos recalculados."}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel className="border-white/15 text-white/70 hover:bg-white/5">Cancelar</AlertDialogCancel>
            <AlertDialogAction
              onClick={() =>
                mutation.mutate({ categoryId: pending.category.id, nomineeId: pending.nominee.id })
              }
              className="bg-[#E6C97E] text-[#0A0B0F] hover:bg-[#F3DEA8]"
            >
              Confirmar
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </section>
  );
}