import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { toast } from "sonner";
import { Archive, Crown, Pencil, Plus, Save, Trash2, X } from "lucide-react";
import { adminDeleteArchive, adminSaveArchive, getArchive } from "@/lib/archive-fns";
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

const EMPTY = { id: null, name: "", year: new Date().getFullYear(), tagline: "", note: "" };
const field =
  "mt-1.5 min-h-[44px] w-full rounded-lg border border-white/12 bg-white/[0.04] px-3 text-sm text-white outline-none focus:border-[#E6C97E]/60";
const label = "block text-[10px] font-semibold uppercase tracking-[0.2em] text-white/40";

export default function ArchiveManager() {
  const queryClient = useQueryClient();
  const fetchArchive = useServerFn(getArchive);
  const save = useServerFn(adminSaveArchive);
  const remove = useServerFn(adminDeleteArchive);

  const { data } = useQuery({ queryKey: ["archive"], queryFn: () => fetchArchive({ data: {} }) });
  const sessions = data?.sessions || [];

  const [form, setForm] = useState(EMPTY);
  const [rows, setRows] = useState([{ name: "", points: "" }]);
  const [pendingDelete, setPendingDelete] = useState(null);

  const refresh = () => queryClient.invalidateQueries({ queryKey: ["archive"] });

  const mutation = useMutation({
    mutationFn: () =>
      save({
        data: {
          id: form.id || undefined,
          name: form.name,
          year: Number(form.year),
          tagline: form.tagline,
          note: form.note,
          standings: rows
            .filter((row) => row.name.trim())
            .map((row) => ({ name: row.name.trim(), points: Number(row.points) || 0 })),
        },
      }),
    onSuccess: () => {
      toast.success("Sessão guardada no acervo");
      setForm(EMPTY);
      setRows([{ name: "", points: "" }]);
      refresh();
    },
    onError: (error) => toast.error(error?.message || "Não foi possível salvar a sessão"),
  });

  const deleteMutation = useMutation({
    mutationFn: (id) => remove({ data: { id } }),
    onSuccess: () => {
      toast.success("Sessão removida do acervo");
      setPendingDelete(null);
      setForm(EMPTY);
      setRows([{ name: "", points: "" }]);
      refresh();
    },
    onError: (error) => toast.error(error?.message || "Não foi possível remover a sessão"),
  });

  const set = (key) => (event) => setForm((old) => ({ ...old, [key]: event.target.value }));
  const setRow = (index, key) => (event) =>
    setRows((old) => old.map((row, i) => (i === index ? { ...row, [key]: event.target.value } : row)));

  const startEdit = (session) => {
    setForm({
      id: session.id,
      name: session.name,
      year: session.year,
      tagline: session.tagline || "",
      note: session.note || "",
    });
    setRows(
      session.standings.length
        ? session.standings.map((row) => ({ name: row.name, points: String(row.points) }))
        : [{ name: "", points: "" }],
    );
  };

  return (
    <div className="grid gap-4 lg:grid-cols-[1fr_300px]">
      <section className="rounded-2xl border border-white/10 bg-[#0D0F13]/80 p-5">
        <div className="mb-4 flex items-center justify-between gap-3">
          <h2 className="flex items-center gap-2 font-display text-base font-bold uppercase tracking-wide text-white">
            <Archive className="h-4 w-4 text-[#E6C97E]" /> {form.id ? "Editar sessão" : "Nova sessão"}
          </h2>
          {form.id && (
            <button
              type="button"
              onClick={() => {
                setForm(EMPTY);
                setRows([{ name: "", points: "" }]);
              }}
              className="inline-flex items-center gap-1 text-[10px] font-semibold uppercase tracking-[0.14em] text-white/40 hover:text-white"
            >
              <X className="h-3 w-3" /> cancelar edição
            </button>
          )}
        </div>

        <div className="grid gap-3 sm:grid-cols-2">
          <div className="sm:col-span-2">
            <label className={label}>Nome da sessão</label>
            <input value={form.name} onChange={set("name")} className={field} placeholder="Sessão I — Pichu Awards 2023" />
          </div>
          <div>
            <label className={label}>Ano</label>
            <input type="number" value={form.year} onChange={set("year")} className={field} />
          </div>
          <div>
            <label className={label}>Frase de destaque</label>
            <input value={form.tagline} onChange={set("tagline")} className={field} placeholder="A noite em que tudo começou." />
          </div>
          <div className="sm:col-span-2">
            <label className={label}>Ata / observação</label>
            <input value={form.note} onChange={set("note")} className={field} placeholder="Feito na casa do Pichu, com planilha e pizza." />
          </div>
        </div>

        <div className="mt-5">
          <div className="mb-2 flex items-center justify-between">
            <p className="text-[10px] font-semibold uppercase tracking-[0.2em] text-white/40">Pontuação final</p>
            <button
              type="button"
              onClick={() => setRows((old) => [...old, { name: "", points: "" }])}
              className="inline-flex items-center gap-1 text-[10px] font-semibold uppercase tracking-[0.14em] text-[#E6C97E] hover:text-[#F3DEA8]"
            >
              <Plus className="h-3 w-3" /> adicionar amigo
            </button>
          </div>

          <div className="space-y-2">
            {rows.map((row, index) => (
              <div key={index} className="flex items-center gap-2">
                <span className="w-5 text-center font-display text-sm text-white/25">{index + 1}</span>
                <input
                  value={row.name}
                  onChange={setRow(index, "name")}
                  className="min-h-[44px] flex-1 rounded-lg border border-white/12 bg-white/[0.04] px-3 text-sm text-white outline-none focus:border-[#E6C97E]/60"
                  placeholder="Nome do amigo"
                />
                <input
                  type="number"
                  value={row.points}
                  onChange={setRow(index, "points")}
                  className="min-h-[44px] w-20 rounded-lg border border-white/12 bg-white/[0.04] px-3 text-sm text-white outline-none focus:border-[#E6C97E]/60"
                  placeholder="pts"
                />
                <button
                  type="button"
                  onClick={() => setRows((old) => old.filter((_, i) => i !== index))}
                  disabled={rows.length === 1}
                  className="flex h-9 w-9 items-center justify-center rounded-lg text-white/30 transition hover:text-[#EF4444] disabled:opacity-30"
                  aria-label="Remover linha"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </button>
              </div>
            ))}
          </div>
          <p className="mt-2 text-[10px] text-white/30">
            Só nome e pontos — o campeão é quem tiver a maior pontuação.
          </p>
        </div>

        <button
          type="button"
          onClick={() => mutation.mutate()}
          disabled={mutation.isPending || form.name.trim().length < 2}
          className="mt-4 inline-flex min-h-[44px] items-center gap-2 rounded-lg bg-[#E6C97E] px-5 text-xs font-bold uppercase tracking-[0.18em] text-[#0A0B0F] transition hover:bg-[#F3DEA8] disabled:opacity-40"
        >
          {form.id ? <Save className="h-4 w-4" /> : <Plus className="h-4 w-4" />}
          {mutation.isPending ? "Salvando..." : form.id ? "Salvar sessão" : "Adicionar ao acervo"}
        </button>
      </section>

      <aside className="rounded-2xl border border-white/10 bg-[#0D0F13]/60 p-4">
        <p className="mb-3 text-[10px] font-semibold uppercase tracking-[0.2em] text-white/40">
          Sessões catalogadas · {sessions.length}
        </p>
        {sessions.length ? (
          <ul className="space-y-1.5">
            {sessions.map((session) => (
              <li key={session.id} className="rounded-lg border border-white/[0.07] bg-white/[0.02] px-2.5 py-2">
                <div className="flex items-center justify-between gap-2">
                  <div className="min-w-0">
                    <p className="truncate text-xs text-white">{session.name}</p>
                    <p className="mt-0.5 flex items-center gap-1 text-[10px] text-white/35">
                      <Crown className="h-3 w-3 text-[#E6C97E]" />
                      {session.champion ? `${session.champion.name} · ${session.champion.points} pts` : "sem pontos"}
                    </p>
                  </div>
                  <div className="flex shrink-0 items-center">
                    <button
                      type="button"
                      onClick={() => startEdit(session)}
                      className="flex h-8 w-8 items-center justify-center rounded-md text-white/35 transition hover:text-[#E6C97E]"
                      aria-label="Editar sessão"
                    >
                      <Pencil className="h-3.5 w-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => setPendingDelete(session)}
                      className="flex h-8 w-8 items-center justify-center rounded-md text-white/35 transition hover:text-[#EF4444]"
                      aria-label="Remover sessão"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>
              </li>
            ))}
          </ul>
        ) : (
          <p className="text-[11px] leading-relaxed text-white/30">
            Nenhuma sessão registrada. As anteriores ao site aparecem aqui e no museu.
          </p>
        )}
      </aside>

      <AlertDialog open={!!pendingDelete} onOpenChange={(open) => !open && setPendingDelete(null)}>
        <AlertDialogContent className="border-white/12 bg-[#12141A]">
          <AlertDialogHeader>
            <AlertDialogTitle className="font-display uppercase tracking-wide text-white">
              Remover do acervo
            </AlertDialogTitle>
            <AlertDialogDescription className="text-white/60">
              <span className="text-white">{pendingDelete?.name}</span> e sua pontuação serão apagados do museu.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel className="border-white/15 text-white/70 hover:bg-white/5">Cancelar</AlertDialogCancel>
            <AlertDialogAction
              onClick={() => deleteMutation.mutate(pendingDelete.id)}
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