import { useEffect, useRef, useState } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { toast } from "sonner";
import { ImagePlus, Loader2, Trash2 } from "lucide-react";
import { adminDeleteNominee, adminSaveNominee } from "@/lib/admin-fns";
import { uploadImage } from "@/lib/uploads";
import GameCover from "@/components/shared/GameCover";

const inline =
  "min-w-0 rounded-md border border-transparent bg-transparent px-2 py-1 text-xs text-white placeholder:text-white/25 outline-none transition hover:border-white/10 focus:border-[#E6C97E]/60 focus:bg-white/[0.04]";

export default function NomineeRow({ nominee, categoryId, onTabNextName }) {
  const queryClient = useQueryClient();
  const save = useServerFn(adminSaveNominee);
  const remove = useServerFn(adminDeleteNominee);

  const [form, setForm] = useState({
    name: nominee.name || "",
    subtitle: nominee.subtitle || "",
    imageUrl: nominee.image_url || "",
  });
  const [uploading, setUploading] = useState(false);
  const savedRef = useRef({ name: nominee.name || "", subtitle: nominee.subtitle || "" });
  const fileInput = useRef(null);

  const refresh = () => queryClient.invalidateQueries({ queryKey: ["admin-overview"] });

  const removeNominee = useMutation({
    mutationFn: (id) => remove({ data: { id } }),
    onSuccess: refresh,
    onError: (error) => toast.error(error?.message || "Erro ao remover indicado"),
  });

  useEffect(() => {
    const name = form.name.trim();
    if (!name) return;
    if (name === savedRef.current.name && form.subtitle === savedRef.current.subtitle) return;

    const timer = setTimeout(() => {
      save({ data: { id: nominee.id, categoryId, name, subtitle: form.subtitle, imageUrl: form.imageUrl } })
        .then(() => {
          savedRef.current = { name, subtitle: form.subtitle };
          refresh();
        })
        .catch((error) => toast.error(error?.message || "Erro ao salvar indicado"));
    }, 700);
    return () => clearTimeout(timer);
  }, [form]);

  const pickImage = async (event) => {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (!file) return;
    setUploading(true);
    try {
      const fileUrl = await uploadImage(file);
      setForm((old) => ({ ...old, imageUrl: fileUrl }));
      await save({
        data: {
          id: nominee.id,
          categoryId,
          name: form.name.trim() || nominee.name,
          subtitle: form.subtitle,
          imageUrl: fileUrl,
        },
      });
      refresh();
    } catch {
      toast.error("Não foi possível enviar a imagem");
    } finally {
      setUploading(false);
    }
  };

  return (
    <div className="flex items-center gap-2 rounded-lg border border-white/[0.07] bg-white/[0.02] p-1.5">
      <button
        type="button"
        onClick={() => fileInput.current?.click()}
        className="relative h-[40px] w-[40px] shrink-0 overflow-hidden rounded border border-white/10 text-white/30 transition hover:border-[#E6C97E]/50 hover:text-[#E6C97E]"
        title="Trocar imagem"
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
          data-nominee-name-input="true"
          value={form.name}
          onChange={(event) => setForm((old) => ({ ...old, name: event.target.value }))}
          onKeyDown={(event) => {
            if (event.key !== "Tab" || event.shiftKey) return;
            event.preventDefault();
            onTabNextName?.(event.currentTarget);
          }}
          placeholder="Nome do jogo ou pessoa"
          className={inline}
        />
        <input
          value={form.subtitle}
          onChange={(event) => setForm((old) => ({ ...old, subtitle: event.target.value }))}
          placeholder="Estúdio ou detalhe"
          className={inline}
        />
      </div>

      <button
        type="button"
        onClick={() => removeNominee.mutate(nominee.id)}
        className="flex h-8 w-8 shrink-0 items-center justify-center rounded-md text-white/30 transition hover:bg-[#EF4444]/10 hover:text-[#EF4444]"
        title="Remover indicado"
      >
        <Trash2 className="h-3.5 w-3.5" />
      </button>
    </div>
  );
}