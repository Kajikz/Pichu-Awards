import { useEffect, useRef, useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { toast } from "sonner";
import { ChevronDown, GripVertical, Plus, Trash2, Trophy } from "lucide-react";
import { adminSaveCategory } from "@/lib/admin-fns";
import NomineeRow from "@/components/admin/NomineeRow";
import NomineeDraft from "@/components/admin/NomineeDraft";
import { cn } from "@/lib/utils";

const inline =
  "min-w-0 rounded-md border border-transparent bg-transparent px-2 py-1 text-sm text-white placeholder:text-white/25 outline-none transition hover:border-white/10 focus:border-[#E6C97E]/60 focus:bg-white/[0.04]";

export default function CategoryEditor({ category, editionId, index, dragHandleProps, isDragging, onDelete }) {
  const queryClient = useQueryClient();
  const save = useServerFn(adminSaveCategory);

  const [form, setForm] = useState({
    name: category.name || "",
    description: category.description || "",
    points: category.points ?? 1,
    isGoty: !!category.is_goty,
    isNarrative: !!category.is_narrative,
    isDirection: !!category.is_direction,
    isActing: !!category.is_acting,
  });
  const savedRef = useRef({
    name: (category.name || "").trim(),
    description: category.description || "",
    points: category.points ?? 1,
    isGoty: !!category.is_goty,
    isNarrative: !!category.is_narrative,
    isDirection: !!category.is_direction,
    isActing: !!category.is_acting,
  });
  const [open, setOpen] = useState(false);
  const [drafts, setDrafts] = useState([]);

  const refresh = () => queryClient.invalidateQueries({ queryKey: ["admin-overview"] });

  useEffect(() => {
    const name = form.name.trim();
    if (name.length < 2) return;
    const points = Number(form.points) || 0;
    const changed =
      name !== savedRef.current.name ||
      form.description !== savedRef.current.description ||
      points !== Number(savedRef.current.points) ||
      form.isGoty !== savedRef.current.isGoty ||
      form.isNarrative !== savedRef.current.isNarrative ||
      form.isDirection !== savedRef.current.isDirection ||
      form.isActing !== savedRef.current.isActing;
    if (!changed) return;

    const timer = setTimeout(() => {
      save({
        data: {
          id: category.id,
          editionId,
          name,
          description: form.description,
          points,
          isGoty: form.isGoty,
          isNarrative: form.isNarrative,
          isDirection: form.isDirection,
          isActing: form.isActing,
        },
      })
        .then(() => {
          savedRef.current = {
            name,
            description: form.description,
            points,
            isGoty: form.isGoty,
            isNarrative: form.isNarrative,
            isDirection: form.isDirection,
            isActing: form.isActing,
          };
          refresh();
        })
        .catch((error) => toast.error(error?.message || "Erro ao salvar categoria"));
    }, 700);
    return () => clearTimeout(timer);
  }, [form]);

  const set = (key) => (event) =>
    setForm((old) => ({ ...old, [key]: event.target.type === "checkbox" ? event.target.checked : event.target.value }));

  const handleNomineeNameTab = (currentInput) => {
    const container = currentInput.closest("[data-category-editor]");
    const scope = container || document;
    const inputs = Array.from(scope.querySelectorAll('[data-nominee-name-input="true"]'));
    const indexOfCurrent = inputs.indexOf(currentInput);
    const next = indexOfCurrent >= 0 ? inputs[indexOfCurrent + 1] : null;
    if (next) {
      next.focus();
      return;
    }
    setDrafts((old) => [...old, { key: `draft-${Date.now()}-${Math.random().toString(36).slice(2)}` }]);
  };

  return (
    <div
      data-category-editor={category.id}
      className={cn(
        "rounded-xl border bg-[#0D0F13]/80 transition",
        isDragging ? "border-[#E6C97E]/60 shadow-lg" : "border-white/10",
      )}
    >
      <div className="flex items-center gap-1.5 px-2 py-2 sm:gap-2 sm:px-2.5">
        <span
          {...dragHandleProps}
          className="flex h-8 w-6 shrink-0 cursor-grab items-center justify-center text-white/25 transition hover:text-white/70 active:cursor-grabbing"
          title="Arraste para mover"
        >
          <GripVertical className="h-4 w-4" />
        </span>
        <span className="hidden w-5 shrink-0 font-mono text-[11px] text-white/25 sm:block">
          {String(index + 1).padStart(2, "0")}
        </span>

        <input value={form.name} onChange={set("name")} placeholder="Título da categoria" className={cn(inline, "flex-1 font-semibold")} />

        <input
          type="number"
          min={0}
          max={50}
          value={form.points}
          onChange={set("points")}
          className="h-8 w-14 shrink-0 rounded-md border border-white/10 bg-white/[0.03] text-center text-xs text-[#E6C97E] outline-none focus:border-[#E6C97E]/60"
          title="Pontos"
        />

        <button
          type="button"
          onClick={() => setForm((old) => ({ ...old, isGoty: !old.isGoty }))}
          className={cn(
            "flex h-8 w-8 shrink-0 items-center justify-center rounded-md transition",
            form.isGoty ? "text-[#E6C97E]" : "text-white/25 hover:text-white/60",
          )}
          title="Prêmio principal (GOTY/desempate)"
        >
          <Trophy className="h-3.5 w-3.5" />
        </button>

        <span className="hidden shrink-0 text-[10px] text-white/30 md:block">{category.nominees.length} ind.</span>

        <button
          type="button"
          onClick={() => setOpen((old) => !old)}
          className="flex h-8 w-8 shrink-0 items-center justify-center rounded-md text-white/40 transition hover:text-white"
          title="Indicados e descrição"
        >
          <ChevronDown className={cn("h-4 w-4 transition", open && "rotate-180")} />
        </button>

        <button
          type="button"
          onClick={onDelete}
          className="flex h-8 w-8 shrink-0 items-center justify-center rounded-md text-white/30 transition hover:bg-[#EF4444]/10 hover:text-[#EF4444]"
          title="Remover categoria"
        >
          <Trash2 className="h-3.5 w-3.5" />
        </button>
      </div>

      {open && (
        <div className="border-t border-white/[0.06] px-3 pb-3 pt-2.5">
          <textarea
            value={form.description}
            onChange={set("description")}
            rows={2}
            placeholder="Descrição para quem vota - o que esta categoria premia"
            className="w-full resize-none rounded-md border border-white/[0.08] bg-white/[0.02] px-2.5 py-2 text-xs leading-relaxed text-white placeholder:text-white/25 outline-none focus:border-[#E6C97E]/60"
          />

          <div className="mt-2 flex flex-wrap items-center gap-1.5">
            <span className="mr-1 text-[9px] font-semibold uppercase tracking-[0.16em] text-white/30">Tags (premiações):</span>
            {[
              { key: "isNarrative", label: "Narrativa" },
              { key: "isDirection", label: "Direção" },
              { key: "isActing", label: "Atuação" },
            ].map((tag) => (
              <button
                key={tag.key}
                type="button"
                onClick={() => setForm((old) => ({ ...old, [tag.key]: !old[tag.key] }))}
                className={cn(
                  "rounded-full border px-2.5 py-1 text-[9px] font-semibold uppercase tracking-[0.12em] transition",
                  form[tag.key]
                    ? "border-[#F472B6]/40 bg-[#F472B6]/12 text-[#F9A8D4]"
                    : "border-white/10 bg-white/[0.02] text-white/35 hover:text-white/60",
                )}
                title="Usado para a premiação O Crítico de Cinema"
              >
                {tag.label}
              </button>
            ))}
            <span className="text-[9px] text-white/20">(Crítico de Cinema)</span>
          </div>

          <div className="mt-3 space-y-1.5">
            {category.nominees.map((nominee) => (
              <NomineeRow
                key={nominee.id}
                nominee={nominee}
                categoryId={category.id}
                onTabNextName={handleNomineeNameTab}
              />
            ))}

            {drafts.map((draft) => (
              <NomineeDraft
                key={draft.key}
                categoryId={category.id}
                onTabNextName={handleNomineeNameTab}
                onDone={() => {
                  setDrafts((old) => old.filter((item) => item.key !== draft.key));
                  refresh();
                }}
                onCancel={() => setDrafts((old) => old.filter((item) => item.key !== draft.key))}
              />
            ))}
          </div>

          {!category.nominees.length && !drafts.length && (
            <p className="rounded-lg border border-dashed border-white/10 px-3 py-3 text-center text-[11px] text-white/30">
              Nenhum indicado ainda.
            </p>
          )}

          <button
            type="button"
            onClick={() => setDrafts((old) => [...old, { key: `draft-${Date.now()}-${old.length}` }])}
            className="mt-2 inline-flex min-h-[36px] items-center gap-1.5 rounded-full border border-[#E6C97E]/40 px-4 text-[10px] font-bold uppercase tracking-[0.16em] text-[#E6C97E] transition hover:bg-[#E6C97E]/10"
          >
            <Plus className="h-3.5 w-3.5" /> Adicionar
          </button>
        </div>
      )}
    </div>
  );
}