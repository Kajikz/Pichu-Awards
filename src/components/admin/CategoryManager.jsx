import { useEffect, useState } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { toast } from "sonner";
import { Plus, Trophy } from "lucide-react";
import { DragDropContext, Draggable, Droppable } from "@hello-pangea/dnd";
import { adminDeleteCategory, adminReorderCategories, adminSaveCategory } from "@/lib/admin-fns";
import CategoryEditor from "@/components/admin/CategoryEditor";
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

export default function CategoryManager({ edition, categories = [] }) {
  const queryClient = useQueryClient();
  const saveCategory = useServerFn(adminSaveCategory);
  const deleteCategory = useServerFn(adminDeleteCategory);
  const reorderCategories = useServerFn(adminReorderCategories);

  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [points, setPoints] = useState(1);
  const [pendingDelete, setPendingDelete] = useState(null);
  const [orderIds, setOrderIds] = useState(() => categories.map((category) => category.id));

  useEffect(() => {
    setOrderIds((old) => {
      const present = new Set(categories.map((category) => category.id));
      const kept = old.filter((id) => present.has(id));
      const added = categories.map((category) => category.id).filter((id) => !kept.includes(id));
      const next = [...kept, ...added];
      return next.length === old.length && next.every((id, index) => id === old[index]) ? old : next;
    });
  }, [categories]);

  const byId = new Map(categories.map((category) => [category.id, category]));
  const ordered = orderIds.map((id) => byId.get(id)).filter(Boolean);
  const remaining = categories.filter((category) => !orderIds.includes(category.id));
  const list = [...ordered, ...remaining];

  const refresh = () => {
    queryClient.invalidateQueries({ queryKey: ["admin-overview"] });
    queryClient.invalidateQueries({ queryKey: ["home"] });
    queryClient.invalidateQueries({ queryKey: ["ballot"] });
  };

  const addMutation = useMutation({
    mutationFn: () => saveCategory({ data: { editionId: edition.id, name, description, points: Number(points) } }),
    onSuccess: () => {
      toast.success("Categoria criada");
      setName("");
      setDescription("");
      setPoints(1);
      refresh();
    },
    onError: (error) => toast.error(error?.message || "Erro ao criar categoria"),
  });

  const deleteMutation = useMutation({
    mutationFn: (id) => deleteCategory({ data: { id } }),
    onSuccess: () => {
      toast.success("Categoria removida");
      refresh();
    },
    onError: (error) => toast.error(error?.message || "Erro ao remover categoria"),
  });

  const reorderMutation = useMutation({
    mutationFn: (orderedIds) => reorderCategories({ data: { orderedIds } }),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ["admin-overview"] }),
    onError: (error) => {
      toast.error(error?.message || "Erro ao reordenar");
      queryClient.invalidateQueries({ queryKey: ["admin-overview"] });
    },
  });

  const onDragEnd = (result) => {
    if (!result.destination || result.destination.index === result.source.index) return;
    const next = Array.from(list);
    const [moved] = next.splice(result.source.index, 1);
    next.splice(result.destination.index, 0, moved);
    setOrderIds(next.map((category) => category.id));
    reorderMutation.mutate(next.map((category) => category.id));
  };

  if (!edition) return <p className="text-sm text-white/40">Crie uma edição primeiro.</p>;

  return (
    <div className="space-y-4">
      <section className="rounded-2xl border border-white/10 bg-[#0D0F13]/80 p-4">
        <p className="mb-2 text-[10px] font-bold uppercase tracking-[0.2em] text-white/40">Nova categoria</p>
        <div className="flex flex-wrap gap-2">
          <input
            value={name}
            onChange={(event) => setName(event.target.value)}
            placeholder="Melhor Narrativa"
            className="min-h-[44px] flex-1 rounded-lg border border-white/12 bg-white/[0.04] px-3 text-sm text-white outline-none focus:border-[#E6C97E]/60"
          />
          <input
            type="number"
            min={0}
            max={50}
            value={points}
            onChange={(event) => setPoints(event.target.value)}
            className="min-h-[44px] w-20 rounded-lg border border-white/12 bg-white/[0.04] px-3 text-sm text-white outline-none focus:border-[#E6C97E]/60"
          />
          <button
            type="button"
            onClick={() => addMutation.mutate()}
            disabled={addMutation.isPending || name.trim().length < 2}
            className="inline-flex min-h-[44px] items-center gap-1.5 rounded-lg bg-[#E6C97E] px-4 text-xs font-bold uppercase tracking-[0.16em] text-[#0A0B0F] disabled:opacity-40"
          >
            <Plus className="h-4 w-4" /> Adicionar
          </button>
          <input
            value={description}
            onChange={(event) => setDescription(event.target.value)}
            placeholder="Descrição da categoria — aparece para quem está votando"
            className="min-h-[44px] w-full rounded-lg border border-white/12 bg-white/[0.04] px-3 text-sm text-white outline-none focus:border-[#E6C97E]/60"
          />
        </div>
      </section>

      <p className="text-[10px] uppercase tracking-[0.2em] text-white/25">
        Edite direto na linha · tudo salva sozinho · arraste pela alça para mover para qualquer posição
      </p>

      <DragDropContext onDragEnd={onDragEnd}>
        <Droppable droppableId="categorias">
          {(provided) => (
            <ul ref={provided.innerRef} {...provided.droppableProps} className="space-y-2">
              {list.map((category, index) => (
                <Draggable key={category.id} draggableId={category.id} index={index}>
                  {(dragProvided, snapshot) => (
                    <li ref={dragProvided.innerRef} {...dragProvided.draggableProps}>
                      <CategoryEditor
                        category={category}
                        editionId={edition.id}
                        index={index}
                        dragHandleProps={dragProvided.dragHandleProps}
                        isDragging={snapshot.isDragging}
                        onDelete={() => setPendingDelete(category)}
                      />
                    </li>
                  )}
                </Draggable>
              ))}
              {provided.placeholder}
            </ul>
          )}
        </Droppable>
      </DragDropContext>

      {!list.length && (
        <p className="flex items-center gap-2 text-sm text-white/40">
          <Trophy className="h-4 w-4" /> Nenhuma categoria cadastrada.
        </p>
      )}

      <AlertDialog open={!!pendingDelete} onOpenChange={(open) => !open && setPendingDelete(null)}>
        <AlertDialogContent className="border-white/12 bg-[#12141A]">
          <AlertDialogHeader>
            <AlertDialogTitle className="font-display uppercase tracking-wide text-white">
              Remover categoria
            </AlertDialogTitle>
            <AlertDialogDescription className="text-white/60">
              "{pendingDelete?.name}" e seus indicados serão removidos, junto com os palpites desta categoria. Esta ação
              não pode ser desfeita.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel className="border-white/15 text-white/70 hover:bg-white/5">Cancelar</AlertDialogCancel>
            <AlertDialogAction
              onClick={() => {
                deleteMutation.mutate(pendingDelete.id);
                setPendingDelete(null);
              }}
              className="bg-[#EF4444] text-white hover:bg-[#F87171]"
            >
              Remover
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}