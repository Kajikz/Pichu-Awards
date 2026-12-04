import { createFileRoute } from "@tanstack/react-router";
import { mkdir, writeFile } from "node:fs/promises";
import { extname, resolve } from "node:path";
import { randomUUID } from "node:crypto";
import { requireUserRoute } from "@/lib/auth-middleware";

const UPLOAD_DIR = resolve(process.cwd(), process.env.UPLOAD_DIR || "data/uploads");
const MAX_BYTES = 5 * 1024 * 1024;

const EXT_BY_TYPE = {
  "image/jpeg": ".jpg",
  "image/png": ".png",
  "image/webp": ".webp",
  "image/gif": ".gif",
  "image/avif": ".avif",
};

function safeExtension(file) {
  const byType = EXT_BY_TYPE[file.type];
  if (byType) return byType;
  const byName = extname(file.name || "").toLowerCase();
  return [".jpg", ".jpeg", ".png", ".webp", ".gif", ".avif"].includes(byName) ? byName : null;
}

export const Route = createFileRoute("/api/uploads")({
  server: {
    middleware: [requireUserRoute],
    handlers: {
      POST: async ({ request }) => {
        let form;
        try {
          form = await request.formData();
        } catch {
          return Response.json({ error: "Requisição inválida" }, { status: 400 });
        }

        const file = form.get("file");
        if (!file || typeof file === "string" || typeof file.arrayBuffer !== "function") {
          return Response.json({ error: "Nenhum arquivo enviado" }, { status: 400 });
        }
        if (!file.type?.startsWith("image/")) {
          return Response.json({ error: "Envie uma imagem" }, { status: 415 });
        }
        if (file.size > MAX_BYTES) {
          return Response.json({ error: "A imagem deve ter no máximo 5 MB" }, { status: 413 });
        }

        const extension = safeExtension(file);
        if (!extension) {
          return Response.json({ error: "Formato de imagem não suportado" }, { status: 415 });
        }

        const buffer = Buffer.from(await file.arrayBuffer());
        const filename = `${randomUUID()}${extension}`;
        await mkdir(UPLOAD_DIR, { recursive: true });
        await writeFile(resolve(UPLOAD_DIR, filename), buffer);

        return Response.json({ file_url: `/uploads/${filename}`, name: filename, size: file.size });
      },
    },
  },
});
