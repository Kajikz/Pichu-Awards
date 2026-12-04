// Uploads an image to the app's own endpoint (`POST /api/uploads`), which stores
// it under data/uploads/ and returns its public URL.
export async function uploadImage(file) {
  const body = new FormData();
  body.append("file", file);

  const response = await fetch("/api/uploads", { method: "POST", body });
  if (!response.ok) {
    const message = await response.text().catch(() => "");
    throw new Error(message || "Falha ao enviar a imagem");
  }
  const data = await response.json();
  return data.file_url;
}
