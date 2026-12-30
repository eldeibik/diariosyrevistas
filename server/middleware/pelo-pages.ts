import { readFile } from "node:fs/promises";

/**
 * Sirve las imágenes de página de Revista Pelo (fuente revistapelo.com.ar),
 * guardadas fuera de .output en PELO_DATA_DIR o /opt/diariosyrevistas/pelo-data.
 *   /pelo-pagina/<001..508|060-Suple>/<NNNN>.webp
 */

interface PageEvent {
  url: URL;
  req: { method: string };
}

export default async function peloPages(event: PageEvent, next: () => unknown | Promise<unknown>) {
  const match = /^\/pelo-pagina\/(\d{3}|060-Suple)\/(\d{4})\.webp$/.exec(event.url.pathname);
  if (!match) return next();
  if (event.req.method !== "GET" && event.req.method !== "HEAD") {
    return new Response("Method Not Allowed", { status: 405 });
  }
  const { peloPageFile } = await import("../../src/lib/pelo.server");
  const file = peloPageFile(match[1], match[2]);
  if (!file) return new Response("Not found", { status: 404 });
  try {
    const body = await readFile(file);
    return new Response(event.req.method === "HEAD" ? null : new Uint8Array(body), {
      status: 200,
      headers: {
        "content-type": "image/webp",
        "cache-control": "public, max-age=604800",
      },
    });
  } catch {
    return new Response("Not found", { status: 404 });
  }
}
