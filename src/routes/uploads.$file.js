import { createFileRoute } from "@tanstack/react-router";
import { readFile } from "node:fs/promises";
import { basename, resolve } from "node:path";

const UPLOAD_DIR = resolve(process.cwd(), process.env.UPLOAD_DIR || "data/uploads");

const CONTENT_TYPES = {
  ".jpg": "image/jpeg",
  ".jpeg": "image/jpeg",
  ".png": "image/png",
  ".webp": "image/webp",
  ".gif": "image/gif",
  ".avif": "image/avif",
};

export const Route = createFileRoute("/uploads/$file")({
  server: {
    handlers: {
      GET: async ({ params }) => {
        // basename() prevents path traversal: only a plain file name is read.
        const filename = basename(params.file);
        if (!filename || filename !== params.file) {
          return new Response("Not found", { status: 404 });
        }

        try {
          const data = await readFile(resolve(UPLOAD_DIR, filename));
          const extension = filename.slice(filename.lastIndexOf(".")).toLowerCase();
          return new Response(data, {
            headers: {
              "Content-Type": CONTENT_TYPES[extension] || "application/octet-stream",
              "Cache-Control": "public, max-age=31536000, immutable",
            },
          });
        } catch {
          return new Response("Not found", { status: 404 });
        }
      },
    },
  },
});
