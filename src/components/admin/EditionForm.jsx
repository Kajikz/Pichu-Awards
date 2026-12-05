import { useEffect, useState } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { toast } from "sonner";
import { CalendarClock, Check, Copy, Lock, Play, Save, Square, Trash2, Unlock } from "lucide-react";
import { adminDeleteEdition, adminSaveEdition, adminSetEditionStatus } from "@/lib/admin-fns";
import { fromLocalInput, toLocalInput } from "@/lib/format";
import { STATUS_LABELS, normalizeEditionStatus } from "@/lib/scoring";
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

const emptyForm = () => ({
  name: `Pichu Awards ${new Date().getFullYear()}`,
  year: new Date().getFullYear(),
  tagline: "",
  event: "",
  deadline: "",
  status: "draft",
  is_current: false,
});

const STATUS_HELP = {
  draft: "Em preparação: a edição existe, mas a votação ainda não está aberta.",
  open: "Votação aberta: os participantes podem escolher e enviar os palpites.",
  locked:
    "Palpites encerrados: ninguém mais envia. Quem enviou passa a ver os palpites de quem também enviou; depois do prazo, todos veem.",
  live: "Ao vivo: a cerimônia está rolando. Use quando começar antes ou depois do horário previsto.",
  finished: "Encerrada: bolão finalizado, com o resultado consolidado.",
};

const STATUS_OPTIONS = [
  { value: "draft", label: "Em preparação (votação fechada)" },
  { value: "open", label: "Votação aberta" },
  { value: "locked", label: "Palpites encerrados" },
  { value: "live", label: "Ao vivo (cerimônia)" },
  { value: "finished", label: "Encerrada" },
];

const QUICK_ACTIONS = [
  { status: "open", icon: Unlock, className: "border-[#00E5FF]/35 text-[#8BEFFF] hover:bg-[#00E5FF]/10" },
  { status: "locked", icon: Lock, className: "border-[#FB7185]/35 text-[#FDA4AF] hover:bg-[#FB7185]/10" },
  { status: "live", icon: Play, className: "border-[#10B981]/35 text-[#6EE7B7] hover:bg-[#10B981]/10" },
  { status: "finished", icon: Square, className: "border-[#E6C97E]/35 text-[#E6C97E] hover:bg-[#E6C97E]/10" },
];

const label = "mb-1.5 block text-[10px] font-semibold uppercase tracking-[0.18em] text-white/45";
const input =
  "min-h-[44px] w-full rounded-lg border border-white/12 bg-[#12141A] px-3 text-sm text-white outline-none transition-colors focus:border-[#E6C97E]/60";
const optionClass = "bg-[#12141A] text-white";

export default function EditionForm({ editions = [], edition, onSelect, onSaved }) {
  const queryClient = useQueryClient();
  const save = useServerFn(adminSaveEdition);
  const setStatus = useServerFn(adminSetEditionStatus);
  const removeEdition = useServerFn(adminDeleteEdition);

  const [form, setForm] = useState(emptyForm);
  const [isNew, setIsNew] = useState(!edition);
  const [copyFrom, setCopyFrom] = useState("");
  const [confirmDeleteOpen, setConfirmDeleteOpen] = useState(false);

  useEffect(() => {
    if (edition && !isNew) {
      const status = normalizeEditionStatus(edition.status);
      setForm({
        name: edition.name || "",
        year: edition.year || new Date().getFullYear(),
        tagline: edition.tagline || "",
        event: toLocalInput(edition.event_datetime),
        deadline: toLocalInput(edition.predictions_deadline),
        status: status === "upcoming" ? "draft" : status,
        is_current: !!edition.is_current,
      });
    }
  }, [edition?.id, isNew]);

  const refresh = (selectId) => {
    queryClient.invalidateQueries({ queryKey: ["admin-overview"] });
    queryClient.invalidateQueries({ queryKey: ["home"] });
    queryClient.invalidateQueries({ queryKey: ["ballot"] });
    queryClient.invalidateQueries({ queryKey: ["members"] });
    queryClient.invalidateQueries({ queryKey: ["live"] });
    queryClient.invalidateQueries({ queryKey: ["ranking"] });
    if (selectId) onSaved?.(selectId);
  };

  const mutation = useMutation({
    mutationFn: () =>
      save({
        data: {
          id: isNew ? undefined : edition?.id,
          name: form.name.trim(),
          year: Number(form.year),
          tagline: form.tagline,
          event_datetime: fromLocalInput(form.event),
          predictions_deadline: fromLocalInput(form.deadline),
          status: form.status,
          is_current: !!form.is_current,
          copyFromId: isNew ? copyFrom || undefined : undefined,
        },
      }),
    onSuccess: (saved) => {
      toast.success("Edição salva");
      setIsNew(false);
      refresh(saved?.id);
    },
    onError: (error) => toast.error(error?.message || "Não foi possível salvar a edição"),
  });

  const statusMutation = useMutation({
    mutationFn: (status) => setStatus({ data: { editionId: edition.id, status } }),
    onSuccess: (_result, status) => {
      setForm((current) => ({ ...current, status }));
      toast.success("Situação atualizada");
      refresh(edition?.id);
    },
    onError: (error) => toast.error(error?.message || "Não foi possível atualizar a situação"),
  });

  const deleteMutation = useMutation({
    mutationFn: () => removeEdition({ data: { editionId: edition.id } }),
    onSuccess: (result) => {
      toast.success("Edição excluída");
      setConfirmDeleteOpen(false);
      queryClient.invalidateQueries({ queryKey: ["admin-overview"] });
      queryClient.invalidateQueries({ queryKey: ["home"] });
      queryClient.invalidateQueries({ queryKey: ["ballot"] });
      queryClient.invalidateQueries({ queryKey: ["members"] });
      queryClient.invalidateQueries({ queryKey: ["live"] });
      queryClient.invalidateQueries({ queryKey: ["ranking"] });
      if (result?.nextEditionId) {
        setIsNew(false);
        onSaved?.(result.nextEditionId);
      } else {
        setIsNew(true);
        setForm(emptyForm());
        setCopyFrom("");
        onSelect?.(null);
      }
    },
    onError: (error) => toast.error(error?.message || "Não foi possível excluir a edição"),
  });

  function selectEdition(value) {
    if (value === "__new") {
      setIsNew(true);
      setForm(emptyForm());
      setCopyFrom(edition?.id || editions[0]?.id || "");
      onSelect?.(null);
      return;
    }
    setIsNew(false);
    onSelect?.(value);
  }

  const set = (key) => (event) =>
    setForm((current) => ({
      ...current,
      [key]: event.target.type === "checkbox" ? event.target.checked : event.target.value,
    }));

  return (
    <section className="rounded-2xl border border-white/10 bg-[#0D0F13]/80 p-5">
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <h2 className="flex items-center gap-2 font-display text-base font-bold uppercase tracking-wide text-white">
          <CalendarClock className="h-4 w-4 text-[#E6C97E]" /> Edição
        </h2>
        <select
          value={isNew ? "__new" : edition?.id || ""}
          onChange={(event) => selectEdition(event.target.value)}
          className="min-h-[40px] rounded-lg border border-white/12 bg-[#12141A] px-3 text-sm text-white outline-none focus:border-[#E6C97E]/60"
        >
          <option value="__new" className={optionClass}>
            + nova edição
          </option>
          {editions.map((item) => (
            <option key={item.id} value={item.id} className={optionClass}>
              {item.name}
              {item.is_current ? " (atual)" : ""}
            </option>
          ))}
        </select>
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <div className="sm:col-span-2">
          <label className={label}>Nome</label>
          <input className={input} value={form.name || ""} onChange={set("name")} placeholder="Pichu Awards 2026" />
        </div>
        <div>
          <label className={label}>Ano</label>
          <input className={input} type="number" value={form.year || ""} onChange={set("year")} />
        </div>
        <div>
          <label className={label}>Frase curta</label>
          <input className={input} value={form.tagline || ""} onChange={set("tagline")} placeholder="Opcional" />
        </div>

        {isNew && editions.length > 0 && (
          <div className="rounded-xl border border-[#00E5FF]/15 bg-[#00E5FF]/[0.04] p-4 sm:col-span-2">
            <label className={label}>Começar com as categorias e indicados de</label>
            <select value={copyFrom} onChange={(event) => setCopyFrom(event.target.value)} className={input}>
              <option value="" className={optionClass}>
                Nada — começar com a edição vazia
              </option>
              {editions.map((item) => (
                <option key={item.id} value={item.id} className={optionClass}>
                  {item.name}
                </option>
              ))}
            </select>
            <p className="mt-2 flex items-start gap-2 text-xs leading-relaxed text-white/50">
              <Copy className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#00E5FF]" />
              As categorias e os indicados são copiados para a nova edição, sem os vencedores. A edição anterior
              continua no histórico.
            </p>
          </div>
        )}

        <div>
          <label className={label}>Prazo dos palpites (agenda)</label>
          <input className={input} type="datetime-local" value={form.deadline || ""} onChange={set("deadline")} />
        </div>
        <div>
          <label className={label}>Início da cerimônia (agenda)</label>
          <input className={input} type="datetime-local" value={form.event || ""} onChange={set("event")} />
        </div>

        <div className="sm:col-span-2">
          <label className={label}>Situação (controle manual)</label>
          <select value={form.status || "draft"} onChange={set("status")} className={input}>
            {STATUS_OPTIONS.map((option) => (
              <option key={option.value} value={option.value} className={optionClass}>
                {option.label}
              </option>
            ))}
          </select>
          <p className="mt-2 text-xs leading-relaxed text-[#E6C97E]/80">{STATUS_HELP[form.status || "draft"]}</p>
        </div>

        <label className="flex items-center gap-3 text-sm text-white/75 sm:col-span-2">
          <input
            type="checkbox"
            checked={!!form.is_current}
            onChange={set("is_current")}
            className="h-4 w-4 accent-[#E6C97E]"
          />
          Edição em exibição no site
        </label>
      </div>

      <p className="mt-4 text-[11px] leading-relaxed text-white/40">
        A <span className="text-white/60">Situação</span> é quem manda na experiência (abrir/encerrar votação e iniciar o
        ao vivo), independente do horário. As datas servem apenas como agenda.
      </p>

      {!isNew && edition?.id && (
        <div className="mt-4 border-t border-white/10 pt-4">
          <p className={label}>Ações rápidas (aplicam na hora)</p>
          <div className="flex flex-wrap gap-2">
            {QUICK_ACTIONS.map((action) => {
              const Icon = action.icon;
              const active = (form.status || "draft") === action.status;
              return (
                <button
                  key={action.status}
                  type="button"
                  disabled={statusMutation.isPending}
                  onClick={() => statusMutation.mutate(action.status)}
                  className={`inline-flex min-h-[38px] items-center gap-2 rounded-lg border px-3 text-[11px] font-semibold uppercase tracking-[0.08em] transition-colors disabled:opacity-50 ${
                    active
                      ? "border-[#E6C97E]/50 bg-[#E6C97E]/10 text-[#E6C97E]"
                      : action.className
                  }`}
                >
                  {active ? <Check className="h-3.5 w-3.5" /> : <Icon className="h-3.5 w-3.5" />}
                  {STATUS_LABELS[action.status]}
                </button>
              );
            })}
          </div>
        </div>
      )}

      <div className="mt-5 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <button
          type="button"
          onClick={() => mutation.mutate()}
          disabled={mutation.isPending || (form.name || "").trim().length < 2}
          className="inline-flex min-h-[44px] w-full items-center justify-center gap-2 rounded-xl bg-[#E6C97E] px-4 text-sm font-bold uppercase tracking-[0.14em] text-[#0A0B0F] transition-colors hover:bg-[#DDB85A] disabled:opacity-40 sm:w-auto"
        >
          <Save className="h-4 w-4" />
          {mutation.isPending ? "Salvando..." : isNew ? "Criar edição" : "Salvar edição"}
        </button>

        {!isNew && edition?.id && (
          <button
            type="button"
            onClick={() => setConfirmDeleteOpen(true)}
            disabled={deleteMutation.isPending}
            className="inline-flex min-h-[44px] items-center justify-center gap-2 rounded-xl border border-[#EF4444]/35 px-4 text-[11px] font-semibold uppercase tracking-[0.14em] text-[#FCA5A5] transition-colors hover:bg-[#EF4444]/10 disabled:opacity-50"
          >
            <Trash2 className="h-4 w-4" />
            {deleteMutation.isPending ? "Excluindo..." : "Excluir edição"}
          </button>
        )}
      </div>

      <AlertDialog open={confirmDeleteOpen} onOpenChange={setConfirmDeleteOpen}>
        <AlertDialogContent className="border-white/12 bg-[#12141A]">
          <AlertDialogHeader>
            <AlertDialogTitle className="font-display uppercase tracking-wide text-white">
              Excluir edição?
            </AlertDialogTitle>
            <AlertDialogDescription className="space-y-2 text-white/60">
              <span className="block">
                Isso vai excluir permanentemente a edição{" "}
                <strong className="text-white/85">{edition?.name || "selecionada"}</strong> e também suas categorias,
                indicados, palpites e resultados.
              </span>
              <span className="block text-[#FCA5A5]">Essa ação não pode ser desfeita.</span>
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel className="border-white/15 text-white/70 hover:bg-white/5" disabled={deleteMutation.isPending}>
              Cancelar
            </AlertDialogCancel>
            <AlertDialogAction
              onClick={() => {
                if (edition?.id && !deleteMutation.isPending) deleteMutation.mutate();
              }}
              disabled={deleteMutation.isPending}
              className="bg-[#EF4444] text-white hover:bg-[#DC2626]"
            >
              {deleteMutation.isPending ? "Excluindo..." : "Excluir edição"}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </section>
  );
}
