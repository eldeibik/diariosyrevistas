import { createServerFn } from "@tanstack/react-start";

type Box = { x: number; y: number; w: number; h: number };

export type WordSpot =
  | {
      ok: true;
      image: string;
      boxes: Box[];
      page: number;
      pages: number;
      prefix: string;
      suffix: string;
    }
  | { ok: false };

type Part = {
  page?: number;
  page_width?: number;
  page_height?: number;
  boxes?: Array<{ l?: number; t?: number; r?: number; b?: number }>;
};

type Match = {
  text?: string;
  par?: Part[];
};

const cache = new Map<string, { at: number; value: WordSpot }>();
const TTL = 10 * 60 * 1000;

function safeId(id: string): string {
  return /^[A-Za-z0-9][A-Za-z0-9_.-]{0,160}$/.test(id) ? id : "";
}

function wordsOf(excerpt: string): string[] {
  return excerpt
    .replace(/\{\{\{|\}\}\}/g, " ")
    .toLowerCase()
    .split(/[^\p{L}\p{N}]+/u)
    .filter((word) => word.length > 3)
    .slice(0, 10);
}

function choose(matches: Match[], excerpt: string): Match | undefined {
  const words = wordsOf(excerpt);
  let best: Match | undefined;
  let score = -1;
  for (const match of matches) {
    const hay = (match.text || "").replace(/<[^>]+>/g, "").toLowerCase();
    const next = words.reduce((count, word) => count + (hay.includes(word) ? 1 : 0), 0);
    if (next > score) {
      best = match;
      score = next;
    }
  }
  return best;
}

function pageOf(value: unknown): number | undefined {
  const page = typeof value === "number" ? value : typeof value === "string" ? Number(value) : NaN;
  if (!Number.isFinite(page) || page < 0 || page > 5000) return undefined;
  return Math.floor(page);
}

function rects(part: Part): Box[] {
  const width = part.page_width;
  const height = part.page_height;
  if (!width || !height || pageOf(part.page) == null) return [];
  const boxes: Box[] = [];
  for (const box of part.boxes || []) {
    if (box.l == null || box.t == null || box.r == null || box.b == null) continue;
    const w = (box.r - box.l) / width;
    const h = (box.b - box.t) / height;
    if (w <= 0 || h <= 0 || w > 0.9 || h > 0.5) continue;
    boxes.push({ x: box.l / width, y: box.t / height, w, h });
  }
  return boxes;
}

export const locateWord = createServerFn({ method: "GET" })
  .validator((input: { id?: string; q?: string; excerpt?: string; pdf?: string }) => ({
    id: safeId(String(input?.id || "")),
    q: String(input?.q || "").replace(/\//g, " ").replace(/\s+/g, " ").trim().slice(0, 80),
    excerpt: String(input?.excerpt || "").slice(0, 400),
    pdf: String(input?.pdf || "").slice(0, 400),
  }))
  .handler(async ({ data }): Promise<WordSpot> => {
    if (data.q.length < 2) return { ok: false };
    if (!data.id && !bundledFile(data.pdf)) return { ok: false };
    const key = `${data.id}|${data.pdf}|${data.q}|${data.excerpt}`;
    const hit = cache.get(key);
    if (hit && Date.now() - hit.at < TTL) return hit.value;

    const value = await findSpot(data.id, data.q, data.excerpt, data.pdf);
    cache.set(key, { at: Date.now(), value });
    if (cache.size > 40) {
      const oldest = cache.keys().next().value;
      if (oldest) cache.delete(oldest);
    }
    return value;
  });

function plain(value: string): string {
  return value
    .toLowerCase()
    .normalize("NFD")
    .replace(/\p{M}/gu, "")
    .replace(/[^\p{L}\p{N}]+/gu, "");
}

function bundledFile(pdf: string): { id: string; stem: string } | null {
  const match = /^https:\/\/archive\.org\/download\/([^/?#]+)\/([^?#]+)\.pdf$/i.exec(pdf);
  if (!match) return null;
  let id = "";
  let stem = "";
  try {
    id = decodeURIComponent(match[1]);
    stem = decodeURIComponent(match[2]);
  } catch {
    return null;
  }
  if (!/^[A-Za-z0-9][A-Za-z0-9_.-]{0,160}$/.test(id) || !stem || stem.length > 180) return null;
  // Los PDF de paquetes (p. ej. result_202611 de El Gráfico) viven en subcarpetas: se permite "/",
  // pero no "\\", "\0", "..", "/" al inicio o al final, ni segmentos vacíos "//".
  if (/[\\\0]/.test(stem) || stem.includes("..") || stem.startsWith("/") || stem.endsWith("/") || stem.includes("//")) return null;
  return { id, stem };
}

const locationCache = new Map<string, { at: number; value: { server: string; dir: string } }>();
const LOCATION_TTL = 60 * 60 * 1000;

// server/dir de un ítem de Archive.org, cacheados 1 hora: el metadata completo de paquetes
// grandes (result_202611) pesa ~1,6 MB y no hace falta bajarlo en cada clic.
async function itemLocation(id: string): Promise<{ server: string; dir: string } | null> {
  const hit = locationCache.get(id);
  if (hit && Date.now() - hit.at < LOCATION_TTL) return hit.value;
  const headers = { Accept: "application/json", "User-Agent": "DiariosYRevistas/1.0 (hemeroteca argentina)" };
  const readField = async (field: "server" | "d1" | "dir"): Promise<string> => {
    try {
      const response = await fetch(`https://archive.org/metadata/${encodeURIComponent(id)}/${field}`, {
        headers,
        signal: AbortSignal.timeout(12000),
      });
      if (!response.ok) return "";
      const payload = (await response.json()) as { result?: unknown };
      return typeof payload.result === "string" ? payload.result : "";
    } catch {
      return "";
    }
  };
  const [d1, server0, dir] = await Promise.all([readField("d1"), readField("server"), readField("dir")]);
  const server = d1 || server0;
  if (!/^[a-z0-9.-]+\.archive\.org$/i.test(server) || !dir.startsWith("/")) return null;
  const value = { server, dir };
  locationCache.set(id, { at: Date.now(), value });
  if (locationCache.size > 200) {
    const oldest = locationCache.keys().next().value;
    if (oldest) locationCache.delete(oldest);
  }
  return value;
}

async function findFileSpot(id: string, stem: string, query: string, excerpt: string): Promise<WordSpot> {
  const wanted = plain(query).length >= 2 ? [plain(query)] : [];
  const parts = query
    .toLowerCase()
    .normalize("NFD")
    .replace(/\p{M}/gu, "")
    .split(/[^\p{L}\p{N}]+/u)
    .filter((word) => word.length >= 2);
  const needles = parts.length ? parts : wanted;
  if (!needles.length) return { ok: false };
  try {
    const location = await itemLocation(id);
    if (!location) return { ok: false };
    const { server, dir } = location;

    const hocrResponse = await fetch(
      `https://archive.org/download/${encodeURIComponent(id)}/${encPath(stem)}_hocr.html`,
      {
        headers: { "User-Agent": "DiariosYRevistas/1.0 (hemeroteca argentina)" },
        signal: AbortSignal.timeout(25000),
      },
    );
    if (!hocrResponse.ok) return { ok: false };
    const html = await hocrResponse.text();
    const chunks = html.split('<div class="ocr_page"').slice(1);
    const clue = wordsOf(excerpt);
    const foundPages: { page: number; boxes: Box[]; score: number }[] = [];
    chunks.forEach((chunk, index) => {
      const title = /title="([^"]*)"/.exec(chunk)?.[1] || "";
      const frame = /bbox (\d+) (\d+) (\d+) (\d+)/.exec(title);
      if (!frame) return;
      const width = Number(frame[3]) - Number(frame[1]);
      const height = Number(frame[4]) - Number(frame[2]);
      if (width < 10 || height < 10) return;
      const named = /_(\d{4})\.jp2/.exec(title);
      const page = named ? Number(named[1]) : index;
      const boxes: Box[] = [];
      const texts: string[] = [];
      const words = /<span class="ocrx_word"[^>]*title="([^"]*)"[^>]*>([^<]*)<\/span>/g;
      let found: RegExpExecArray | null;
      while ((found = words.exec(chunk))) {
        const token = plain(found[2]);
        if (!token) continue;
        texts.push(token);
        if (!needles.some((needle) => token === needle)) continue;
        const box = /bbox (\d+) (\d+) (\d+) (\d+)/.exec(found[1]);
        if (!box) continue;
        const x = (Number(box[1]) - Number(frame[1])) / width;
        const y = (Number(box[2]) - Number(frame[2])) / height;
        const w = (Number(box[3]) - Number(box[1])) / width;
        const h = (Number(box[4]) - Number(box[2])) / height;
        if (w <= 0 || h <= 0 || w > 0.9 || h > 0.5) continue;
        boxes.push({ x, y, w, h });
      }
      if (!boxes.length || !needles.every((needle) => texts.includes(needle))) return;
      const hay = texts.join(" ");
      const score = clue.reduce((count, word) => count + (hay.includes(word) ? 1 : 0), 0);
      foundPages.push({ page, boxes: boxes.slice(0, 40), score });
    });
    const best = foundPages.sort((a, b) => b.score - a.score)[0];
    if (!best) return { ok: false };
    // Dentro del _jp2.zip las páginas usan solo el nombre del archivo, sin las subcarpetas.
    const leaf = encodeURIComponent(stem.split("/").pop() || stem);
    const prefix =
      `https://${server}/BookReader/BookReaderImages.php` +
      `?zip=${encPath(`${dir}/${stem}_jp2.zip`)}&file=${leaf}_jp2/${leaf}_`;
    const suffix = `.jp2&id=${encodeURIComponent(id)}&scale=1&rotate=0`;
    const image = `${prefix}${String(best.page).padStart(4, "0")}${suffix}`;
    return {
      ok: true,
      image,
      boxes: best.boxes,
      page: best.page,
      pages: Math.max(chunks.length, best.page + 1),
      prefix,
      suffix,
    };
  } catch {
    return { ok: false };
  }
}

type ItemFile = { name?: string; size?: string | number };

type ItemMeta = {
  server: string;
  dir: string;
  pages: number;
  files: ItemFile[];
};

function encPath(value: string): string {
  return value.split("/").map((part) => encodeURIComponent(part)).join("/");
}

async function itemMeta(id: string): Promise<ItemMeta | null> {
  const metaResponse = await fetch(`https://archive.org/metadata/${encodeURIComponent(id)}`, {
    headers: { Accept: "application/json", "User-Agent": "DiariosYRevistas/1.0 (hemeroteca argentina)" },
    signal: AbortSignal.timeout(12000),
  });
  if (!metaResponse.ok) return null;
  const meta = (await metaResponse.json()) as {
    server?: string;
    d1?: string;
    dir?: string;
    files?: ItemFile[];
    metadata?: { imagecount?: unknown };
  };
  const server = meta.d1 || meta.server || "";
  const dir = meta.dir || "";
  if (!/^[a-z0-9.-]+\.archive\.org$/i.test(server) || !dir.startsWith("/")) return null;
  const counted = Number(meta.metadata?.imagecount);
  const pages = Number.isFinite(counted) && counted > 0 ? Math.min(5000, Math.floor(counted)) : 0;
  return { server, dir, pages, files: meta.files || [] };
}

function leafImage(meta: ItemMeta, id: string, zipName: string, page: number): { image: string; prefix: string; suffix: string } {
  const stem = zipName.replace(/_jp2\.zip$/i, "");
  const prefix =
    `https://${meta.server}/BookReader/BookReaderImages.php` +
    `?zip=${encPath(`${meta.dir}/${zipName}`)}&file=${encPath(`${stem}_jp2/${stem}_`)}`;
  const suffix = `.jp2&id=${encodeURIComponent(id)}&scale=1&rotate=0`;
  return { prefix, suffix, image: `${prefix}${String(page).padStart(4, "0")}${suffix}` };
}

async function findDjvuSpot(meta: ItemMeta, id: string, query: string, excerpt: string): Promise<WordSpot> {
  const xmlFile = meta.files.find((file) => /_djvu\.xml$/i.test(file.name || ""));
  const zipFile = meta.files.find((file) => /_jp2\.zip$/i.test(file.name || ""));
  const xmlName = xmlFile?.name || "";
  const zipName = zipFile?.name || "";
  if (!xmlName || !zipName) return { ok: false };
  const size = Number(xmlFile?.size);
  if (Number.isFinite(size) && size > 12_000_000) return { ok: false };
  const parts = query
    .toLowerCase()
    .normalize("NFD")
    .replace(/\p{M}/gu, "")
    .split(/[^\p{L}\p{N}]+/u)
    .filter((word) => word.length >= 2);
  const needles = parts.length ? parts : [plain(query)].filter((word) => word.length >= 2);
  if (!needles.length) return { ok: false };
  const response = await fetch(`https://archive.org/download/${encodeURIComponent(id)}/${encPath(xmlName)}`, {
    headers: { "User-Agent": "DiariosYRevistas/1.0 (hemeroteca argentina)" },
    signal: AbortSignal.timeout(20000),
  });
  if (!response.ok) return { ok: false };
  const xml = await response.text();
  const clue = wordsOf(excerpt);
  const found: { page: number; boxes: Box[]; score: number }[] = [];
  const chunks = xml.split("<OBJECT").slice(1);
  chunks.forEach((chunk, index) => {
    const width = Number(/width="(\d+)"/.exec(chunk)?.[1]);
    const height = Number(/height="(\d+)"/.exec(chunk)?.[1]);
    if (!width || !height) return;
    const pageName = /name="PAGE" value="([^"]+)"/.exec(chunk)?.[1] || "";
    const numbered = /(\d+)\.djvu/i.exec(pageName);
    const page = numbered ? Number(numbered[1]) : index;
    const boxes: Box[] = [];
    const texts: string[] = [];
    const words = /<WORD coords="(\d+),(\d+),(\d+),(\d+)[^"]*">([^<]*)<\/WORD>/g;
    let match: RegExpExecArray | null;
    while ((match = words.exec(chunk))) {
      const token = plain(match[5]);
      if (!token) continue;
      texts.push(token);
      if (!needles.some((needle) => token === needle)) continue;
      const left = Number(match[1]);
      const yA = Number(match[2]);
      const right = Number(match[3]);
      const yB = Number(match[4]);
      const top = Math.max(yA, yB);
      const bottom = Math.min(yA, yB);
      const w = (right - left) / width;
      const h = (top - bottom) / height;
      if (w <= 0 || h <= 0 || w > 0.9 || h > 0.5) continue;
      boxes.push({ x: left / width, y: (height - top) / height, w, h });
    }
    if (!boxes.length || !needles.every((needle) => texts.includes(needle))) return;
    const hay = texts.join(" ");
    const score = clue.reduce((count, word) => count + (hay.includes(word) ? 1 : 0), 0);
    found.push({ page, boxes: boxes.slice(0, 40), score });
  });
  const best = found.sort((a, b) => b.score - a.score || b.boxes.length - a.boxes.length)[0];
  if (!best) return { ok: false };
  const image = leafImage(meta, id, zipName, best.page);
  const counted = meta.pages || chunks.length;
  return {
    ok: true,
    image: image.image,
    boxes: best.boxes,
    page: best.page,
    pages: Math.max(counted, chunks.length, best.page + 1),
    prefix: image.prefix,
    suffix: image.suffix,
  };
}

async function findSpot(id: string, query: string, excerpt: string, pdf = ""): Promise<WordSpot> {
  if (/^pelo-rp-/.test(id)) {
    const { peloSpot } = await import("./pelo.server");
    return peloSpot(id, query, excerpt);
  }
  const file = bundledFile(pdf);
  if (file) return findFileSpot(file.id, file.stem, query, excerpt);
  try {
    const meta = await itemMeta(id);
    if (!meta) return { ok: false };

    const inside = new URL(`https://${meta.server}/fulltext/inside.php`);
    inside.searchParams.set("item_id", id);
    inside.searchParams.set("doc", id);
    inside.searchParams.set("path", meta.dir);
    inside.searchParams.set("q", query);
    const response = await fetch(inside, {
      headers: { Accept: "application/json", "User-Agent": "DiariosYRevistas/1.0 (hemeroteca argentina)" },
      signal: AbortSignal.timeout(15000),
    });
    if (response.ok) {
      const payload = (await response.json()) as { matches?: Match[] };
      const matches = payload.matches || [];
      const chosen = choose(matches, excerpt);
      const paragraph = chosen?.par?.find((part) => rects(part).length > 0);
      const page = pageOf(paragraph?.page);
      if (page != null) {
        const primary = (chosen?.par || []).filter((part) => pageOf(part.page) === page).flatMap(rects);
        const rest: Box[] = [];
        for (const match of matches) {
          if (match === chosen) continue;
          for (const part of match.par || []) {
            if (pageOf(part.page) !== page) continue;
            rest.push(...rects(part));
          }
        }
        const boxes = [...primary, ...rest].slice(0, 40);
        if (boxes.length) {
          const zipName = `${id}_jp2.zip`;
          const image = leafImage(meta, id, zipName, page);
          return {
            ok: true,
            image: image.image,
            boxes,
            page,
            pages: Math.max(meta.pages, page + 1),
            prefix: image.prefix,
            suffix: image.suffix,
          };
        }
      }
    }
    return await findDjvuSpot(meta, id, query, excerpt);
  } catch {
    return { ok: false };
  }
}
