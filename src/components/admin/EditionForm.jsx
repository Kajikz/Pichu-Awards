import { useEffect, useState } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { toast } from "sonner";
import { CalendarClock, Plus, Save } from "lucide-react";
import { adminSaveEdition } from "@/lib/admin-fns";
import { fromLocalInput, toLocalInput } from "@/lib/format";

const EMPTY = {
  name: "",
  year: new Date().getFullYear(),
  tagline: "",
  event: "",
  deadline: "",
  status: "upcoming",
  is_current: true,
};

const field = "mt-1.5 min-h-[44px] w-full rounded-lg border border-white/12 bg-white/[0.04] px-3 text-sm text-white outline-none focus:border-[#E6C97E]/60";
const label = "block text-[10px] font-semibold uppercase tracking-[0.2em] text-white/40";

export default function EditionForm({ editions = [], edition, onSelect, onSaved }) {
  const queryClient = useQueryClient();
  const save = useServerFn(adminSaveEdition);
  const [form, setForm] = useState(EMPTY);
  const [isNew, setIsNew] = useState(!edition);
  const [copyFrom, setCopyFrom] = useState("");

  useEffect(() => {
    if (edition && !isNew) {
      setForm({
        name: edition.name || "",
        year: edition.year || new Date().getFullYear(),
        tagline: edition.tagline || "",
        event: toLocalInput(edition.event_datetime),
        deadline: toLocalInput(edition.predictions_deadline),
        status: edition.status || "upcoming",
        is_current: !!edition.is_current,
      });
    }
  }, [edition?.id, isNew]);

  const mutation = useMutation({
    mutationFn: () =>
      save({
        data: {
          id: isNew ? undefined : edition?.id,
          name: form.name,
          year: Number(form.year),
          tagline: form.tagline,
          event_datetime: fromLocalInput(form.event),
          predictions_deadline: fromLocalInput(form.deadline),
          status: form.status,
          is_current: form.is_current,
          copyFromId: isNew && copyFrom ? copyFrom : undefined,
        },
      }),
    onSuccess: (result) => {
      toast.success("Edição salva");
      setIsNew(false);
      queryClient.invalidateQueries({ queryKey: ["admin-overview"] });
      queryClient.invalidateQueries({ queryKey: ["home"] });
      onSaved?.(result?.id);
    },
    onError: (error) => toast.error(error?.message || "Não foi possível salvar a edição"),
  });

  const set = (key) => (event) =>
    setForm((old) => ({ ...old, [key]: event.target.type === "checkbox" ? event.target.checked : event.target.value }));

  return (
    <section className="rounded-2xl border border-white/10 bg-[#0D0F13]/80 p-5">
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <h2 className="flex items-center gap-2 font-display text-base font-bold uppercase tracking-wide text-white">
          <CalendarClock className="h-4 w-4 text-[#E6C97E]" /> Edição
        </h2>
        <div className="flex items-center gap-2">
          <select
            value={isNew ? "__new" : edition?.id || ""}
            onChange={(event) => {
              if (event.target.value === "__new") {
                setIsNew(true);
                setForm(EMPTY);
                setCopyFrom(edition?.id || editions[0]?.id || "");
              } else {
                setIsNew(false);
                onSelect?.(event.target.value);
              }
            }}
            className="min-h-[40px] rounded-lg border border-white/12 bg-[#12141A] px-3 text-xs text-white outline-none"
          >
            <option value="__new">+ nova edição</option>
            {editions.map((item) => (
              <option key={item.id} value={item.id}>
                {item.name} · {item.year}
                {item.is_current ? " (atual)" : ""}
              </option>
            ))}
          </select>
        </div>
      </div>

      <div className="grid gap-3 sm:grid-cols-2">
        <div>
          <label className={label}>Nome</label>
          <input value={form.name} onChange={set("name")} className={field} placeholder="Pichu Awards 2026" />
        </div>
        <div>
          <label className={label}>Ano</label>
          <input type="number" value={form.year} onChange={set("year")} className={field} />
        </div>
        {isNew && editions.length > 0 && (
          <div className="sm:col-span-2">
            <label className={label}>Começar com as categorias e indicados de</label>
            <select value={copyFrom} onChange={(event) => setCopyFrom(event.target.value)} className={field}>
              <option value="">Nada — começar com a edição vazia</option>
              {editions.map((item) => (
                <option key={item.id} value={item.id}>
                  {item.name} · {item.year}
                </option>
              ))}
            </select>
            <p className="mt-1.5 text-[10px] text-white/30">
              As categorias e os indicados são copiados para a nova edição, sem os vencedores. A edição anterior continua
              intacta no museu.
            </p>
          </div>
        )}
        <div className="sm:col-span-2">
          <label className={label}>Frase de destaque</label>
          <input
            value={form.tagline}
            onChange={set("tagline")}
            className={field}
            placeholder="Uma noite para consagrar os melhores."
          />
        </div>
        <div>
          <label className={label}>Início da cerimônia</label>
          <input type="datetime-local" value={form.event} onChange={set("event")} className={field} />
        </div>
        <div>
          <label className={label}>Prazo final dos palpites</label>
          <input type="datetime-local" value={form.deadline} onChange={set("deadline")} className={field} />
        </div>
        <div>
          <label className={label}>Situação</label>
          <select value={form.status} onChange={set("status")} className={field}>
            <option value="upcoming">Em preparação</option>
            <option value="live">Ao vivo</option>
            <option value="finished">Encerrada</option>
          </select>
        </div>
        <div className="flex items-end">
          <label className="flex min-h-[44px] w-full cursor-pointer items-center gap-2 rounded-lg border border-white/12 bg-white/[0.04] px-3 text-xs text-white/70">
            <input type="checkbox" checked={form.is_current} onChange={set("is_current")} className="accent-[#E6C97E]" />
            Edição em exibição no site
          </label>
        </div>
      </div>

      <p className="mt-3 text-[11px] leading-relaxed text-white/30">
        O início da cerimônia libera os palpites de todos e inicia a transmissão ao vivo. O prazo final bloqueia novas
        escolhas — os dois horários são independentes.
      </p>

      <button
        type="button"
        onClick={() => mutation.mutate()}
        disabled={mutation.isPending || form.name.trim().length < 2 || !form.event || !form.deadline}
        className="mt-4 inline-flex min-h-[44px] items-center gap-2 rounded-lg bg-[#E6C97E] px-5 text-xs font-bold uppercase tracking-[0.18em] text-[#0A0B0F] transition hover:bg-[#F3DEA8] disabled:opacity-40"
      >
        {isNew ? <Plus className="h-4 w-4" /> : <Save className="h-4 w-4" />}
        {mutation.isPending ? "Salvando..." : isNew ? "Criar edição" : "Salvar edição"}
      </button>
    </section>
  );
}