import { useRef, useState } from "react";
import { useServerFn } from "@tanstack/react-start";
import { toast } from "sonner";
import { ImagePlus, Loader2, X } from "lucide-react";
import { adminSaveNominee } from "@/lib/admin-fns";
import { uploadImage } from "@/lib/uploads";
import GameCover from "@/components/shared/GameCover";

const inline =
  "min-w-0 rounded-md border border-transparent bg-transparent px-2 py-1 text-xs text-white placeholder:text-white/25 outline-none transition hover:border-white/10 focus:border-[#E6C97E]/60 focus:bg-white/[0.04]";

export default function NomineeDraft({ categoryId, onDone, onCancel, onTabNextName }) {
  const save = useServerFn(adminSaveNominee);
  const [form, setForm] = useState({ name: "", subtitle: "", imageUrl: "" });
  const [uploading, setUploading] = useState(false);
  const [saving, setSaving] = useState(false);
  const fileInput = useRef(null);

  const commit = async () => {
    const name = form.name.trim();
    if (saving || !name) return;
    setSaving(true);
    try {
      await save({ data: { categoryId, name, subtitle: form.subtitle, imageUrl: form.imageUrl } });
      onDone?.();
    } catch (error) {
      toast.error(error?.message || "Erro ao adicionar indicado");
      setSaving(false);
    }
  };

  const pickImage = async (event) => {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (!file) return;
    setUploading(true);
    try {
      const fileUrl = await uploadImage(file);
      setForm((old) => ({ ...old, imageUrl: fileUrl }));
    } catch {
      toast.error("Não foi possível enviar a imagem");
    } finally {
      setUploading(false);
    }
  };

  return (
    <div className="flex items-center gap-2 rounded-lg border border-dashed border-[#E6C97E]/40 bg-[#E6C97E]/[0.03] p-1.5">
      <button
        type="button"
        onClick={() => fileInput.current?.click()}
        className="relative h-[40px] w-[40px] shrink-0 overflow-hidden rounded border border-dashed border-white/20 text-white/30 transition hover:border-[#E6C97E]/50 hover:text-[#E6C97E]"
        title="Enviar imagem"
      >
        {form.imageUrl ? (
          <GameCover name={form.name} imageUrl={form.imageUrl} className="h-full w-full" overlay={false} />
        ) : (
          <span className="flex h-full w-full items-center justify-center">
            {uploading ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <ImagePlus className="h-3.5 w-3.5" />}
          </span>
        )}
      </button>
      <input ref={fileInput} type="file" accept="image/*" onChange={pickImage} className="hidden" />

      <div className="grid min-w-0 flex-1 gap-1 sm:grid-cols-2">
        <input
          autoFocus
          data-nominee-name-input="true"
          value={form.name}
          onChange={(event) => setForm((old) => ({ ...old, name: event.target.value }))}
          onBlur={commit}
          onKeyDown={(event) => {
            if (event.key !== "Tab" || event.shiftKey) return;
            if (!form.name.trim()) return;
            event.preventDefault();
            onTabNextName?.(event.currentTarget);
          }}
          placeholder="Nome do jogo ou pessoa"
          className={inline}
        />
        <input
          value={form.subtitle}
          onChange={(event) => setForm((old) => ({ ...old, subtitle: event.target.value }))}
          onBlur={commit}
          placeholder="Estúdio ou detalhe"
          className={inline}
        />
      </div>

      {saving && <Loader2 className="h-3.5 w-3.5 shrink-0 animate-spin text-[#E6C97E]" />}

      <button
        type="button"
        onClick={onCancel}
        className="flex h-8 w-8 shrink-0 items-center justify-center rounded-md text-white/30 transition hover:text-white"
        title="Descartar"
      >
        <X className="h-3.5 w-3.5" />
      </button>
    </div>
  );
}