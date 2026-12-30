import { existsSync } from "node:fs";
import { readFile } from "node:fs/promises";
import { join } from "node:path";
import { gunzipSync } from "node:zlib";
import rows from "@/data/pelo-issues.json";
import { PAGE_SIZE, searchParts, yearHit, type Issue, type IssueResult, type IssueSort } from "@/lib/archive";
import { SORTED_PAGE, slicePage } from "@/lib/sorted-fts";

/**
 * Revista Pelo desde el archivo histórico de revistapelo.com.ar (UNQ).
 * Los PDF de esa fuente son imágenes sin capa de texto, así que el texto por
 * página (OCR propio con Tesseract spa) y las posiciones de cada palabra viven
 * en el servidor, fuera de .output: PELO_DATA_DIR o /opt/diariosyrevistas/pelo-data.
 *   text/<id>.txt        texto por página, páginas separadas por \f
 *   boxes/<id>.json.gz   [{ w, h, words: [[texto, x, y, w, h], ...] }, ...] (0..1)
 *   pages/<id>/NNNN.webp imagen de cada página para el lector
 */

export type PeloRow = { id: string; n: number; year: number; title: string; suple?: boolean };

const issues = rows as PeloRow[];

export const PELO_SLUG = "pelo";
export const PELO_ID_PREFIX = "pelo-rp-";

export function peloDataDir(): string {
  const candidates = [
    process.env.PELO_DATA_DIR,
    "/opt/diariosyrevistas/pelo-data",
    join(process.cwd(), "../pelo-data"),
    "/workspace/rev44/pelo-data",
  ].filter((dir): dir is string => Boolean(dir));
  for (const dir of candidates) {
    if (existsSync(join(dir, "text"))) return dir;
  }
  return candidates[0] || "/opt/diariosyrevistas/pelo-data";
}

export function isPeloId(id: string): boolean {
  return /^pelo-rp-(\d{3}|060-suple)$/.test(id);
}

function fileId(id: string): string {
  const stem = id.slice(PELO_ID_PREFIX.length);
  return stem === "060-suple" ? "060-Suple" : stem;
}

export function peloPdfUrl(row: PeloRow): string {
  return `https://files.revistapelo.com.ar/pdf/${row.id}.pdf`;
}

function peloCover(row: PeloRow): string {
  const n = String(row.n).padStart(3, "0");
  return `https://files.revistapelo.com.ar/tapa/${n}.jpg`;
}

function peloPage(row: PeloRow): string {
  const n = String(row.n).padStart(3, "0");
  return `https://www.revistapelo.com.ar/numeros/${row.year}/${n}/`;
}

function fold(value: string): string {
  return value
    .normalize("NFD")
    .replace(/\p{M}/gu, "")
    .toLowerCase();
}

function escapeRe(value: string): string {
  return value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

/** Palabras y frases de la consulta, plegadas (sin tildes, minúsculas). */
export function peloTerms(raw: string): string[] {
  const { phrases, words } = searchParts(raw);
  return [...phrases, ...words]
    .map((term) => fold(term).replace(/\s+/g, " ").trim())
    .filter((term) => term.replace(/[^\p{L}\p{N}]/gu, "").length >= 2);
}

function termRegex(term: string, flags: string): RegExp {
  const body = term
    .split(" ")
    .map((part) => escapeRe(part))
    .join("[^\\p{L}\\p{N}]+");
  return new RegExp(`(?<![\\p{L}\\p{N}])${body}`, flags + "u");
}

const textCache = new Map<string, string[]>();

async function pagesOf(row: PeloRow): Promise<string[]> {
  const hit = textCache.get(row.id);
  if (hit) return hit;
  try {
    const text = await readFile(join(peloDataDir(), "text", `${row.id}.txt`), "utf8");
    const pages = text.split("\f");
    textCache.set(row.id, pages);
    return pages;
  } catch {
    return [];
  }
}

function baseIssue(row: PeloRow): Issue {
  return {
    id: `${PELO_ID_PREFIX}${row.id === "060-Suple" ? "060-suple" : row.id}`,
    title: row.title,
    date: String(row.year),
    collections: [],
    image: peloCover(row),
    pdf: peloPdfUrl(row),
    pubName: "Pelo",
    pubSlug: PELO_SLUG,
  };
}

function excerptFrom(pageText: string, terms: string[]): string {
  const flat = pageText.replace(/\s+/g, " ").trim();
  if (!flat) return "";
  const folded = fold(flat);
  let at = -1;
  for (const term of terms) {
    const m = termRegex(term, "").exec(folded);
    if (m && (at < 0 || m.index < at)) at = m.index;
  }
  if (at < 0) at = 0;
  const start = Math.max(0, at - 70);
  let slice = flat.slice(start, start + 280);
  if (start > 0) slice = `…${slice}`;
  if (start + 280 < flat.length) slice = `${slice}…`;
  // El plegado puede cambiar largos (raro); si no coincide, se marca sobre el texto plegado.
  const target = fold(slice).length === slice.length ? slice : slice;
  for (const term of terms) {
    const re = termRegex(term, "gi");
    if (fold(target).length === target.length) {
      slice = target.replace(re, (m) => `{{{${m}}}}`);
    }
  }
  return slice;
}

type Hit = { row: PeloRow; issue: Issue; page: number; count: number };

async function searchHits(q: string, year: string): Promise<Hit[]> {
  const terms = peloTerms(q);
  if (!terms.length) return [];
  const regexes = terms.map((term) => termRegex(term, "g"));
  const hits: Hit[] = [];
  for (const row of issues) {
    if (!yearHit(String(row.year), year)) continue;
    const pages = await pagesOf(row);
    if (!pages.length) continue;
    const foldedPages = pages.map((page) => fold(page).replace(/(\p{L})-\s*\n\s*(\p{L})/gu, "$1$2"));
    const whole = foldedPages.join("\n");
    if (!regexes.every((re) => ((re.lastIndex = 0), re.test(whole)))) continue;
    let bestPage = 0;
    let bestScore = -1;
    let total = 0;
    foldedPages.forEach((page, index) => {
      let present = 0;
      let count = 0;
      for (const re of regexes) {
        re.lastIndex = 0;
        const found = page.match(re)?.length ?? 0;
        if (found) present += 1;
        count += found;
      }
      total += count;
      const score = present * 1000 + count;
      if (present && score > bestScore) {
        bestScore = score;
        bestPage = index;
      }
    });
    const issue = baseIssue(row);
    issue.excerpt = excerptFrom(pages[bestPage] || "", terms) || undefined;
    issue.page = bestPage;
    hits.push({ row, issue, page: bestPage, count: total });
  }
  return hits;
}

function byNumber(direction: 1 | -1) {
  return (a: PeloRow, b: PeloRow) => direction * (a.n - b.n || Number(Boolean(a.suple)) - Number(Boolean(b.suple)));
}

export async function peloIssuePage(input: {
  year: string;
  text: string;
  page: number;
  sort: IssueSort;
}): Promise<IssueResult> {
  const needle = fold(input.text.trim());
  const list = issues
    .filter((row) => yearHit(String(row.year), input.year))
    .filter((row) => !needle || fold(`${row.title} ${row.year} numero ${row.n}`).includes(needle))
    .sort(input.sort === "newest" ? byNumber(-1) : byNumber(1));
  const page = Math.max(1, Math.floor(input.page || 1));
  const start = (page - 1) * PAGE_SIZE;
  return {
    ok: true,
    total: list.length,
    page,
    pages: Math.max(1, Math.ceil(list.length / PAGE_SIZE)),
    items: list.slice(start, start + PAGE_SIZE).map(baseIssue),
  };
}

export async function peloNotes(input: {
  q: string;
  year: string;
  page: number;
  sort: string;
}): Promise<IssueResult> {
  const hits = await searchHits(input.q, input.year);
  if (input.sort === "newest") hits.sort((a, b) => b.row.n - a.row.n || Number(Boolean(b.row.suple)) - Number(Boolean(a.row.suple)));
  else if (input.sort === "oldest") hits.sort((a, b) => a.row.n - b.row.n || Number(Boolean(a.row.suple)) - Number(Boolean(b.row.suple)));
  else hits.sort((a, b) => b.count - a.count || a.row.n - b.row.n);
  const slice = slicePage(hits.map((hit) => hit.issue), Math.max(1, input.page || 1), SORTED_PAGE);
  return {
    ok: true,
    total: hits.length,
    page: slice.page,
    pages: slice.pages,
    items: slice.items,
  };
}

export async function peloGlobalHits(q: string, year: string): Promise<Issue[]> {
  const hits = await searchHits(q, year);
  hits.sort((a, b) => b.count - a.count || a.row.n - b.row.n);
  return hits.map((hit) => hit.issue);
}

type BoxPage = { w: number; h: number; words: [string, number, number, number, number][] };

function plain(value: string): string {
  return fold(value).replace(/[^\p{L}\p{N}]+/gu, "");
}

export async function peloSpot(
  id: string,
  query: string,
  excerpt: string,
): Promise<
  | { ok: true; image: string; boxes: { x: number; y: number; w: number; h: number }[]; page: number; pages: number; prefix: string; suffix: string }
  | { ok: false }
> {
  const stem = id.slice(PELO_ID_PREFIX.length);
  const row = issues.find((item) => (item.id === "060-Suple" ? "060-suple" : item.id) === stem);
  if (!row) return { ok: false };
  let pages: BoxPage[];
  try {
    const raw = await readFile(join(peloDataDir(), "boxes", `${row.id}.json.gz`));
    pages = JSON.parse(gunzipSync(raw).toString("utf8")) as BoxPage[];
  } catch {
    return { ok: false };
  }
  const terms = peloTerms(query);
  const singles = terms.flatMap((term) => term.split(" ")).map(plain).filter((word) => word.length >= 2);
  if (!singles.length) return { ok: false };
  const clue = excerpt
    .replace(/\{\{\{|\}\}\}/g, " ")
    .split(/[^\p{L}\p{N}]+/u)
    .map(plain)
    .filter((word) => word.length >= 3);
  const found: { page: number; boxes: { x: number; y: number; w: number; h: number }[]; score: number }[] = [];
  pages.forEach((page, index) => {
    const tokens = page.words.map((word) => plain(word[0]));
    const boxes: { x: number; y: number; w: number; h: number }[] = [];
    page.words.forEach((word, i) => {
      const token = tokens[i];
      if (!token) return;
      const hit = singles.some((needle) => token === needle || (needle.length >= 4 && token.startsWith(needle) && token.length <= needle.length + 2));
      if (!hit) return;
      const [, x, y, w, h] = word;
      if (w <= 0 || h <= 0 || w > 0.9 || h > 0.5) return;
      boxes.push({ x, y, w, h });
    });
    if (!boxes.length) return;
    if (!singles.every((needle) => tokens.some((token) => token === needle || token.startsWith(needle)))) return;
    const hay = tokens.join(" ");
    const score = clue.reduce((count, word) => count + (hay.includes(word) ? 1 : 0), 0);
    found.push({ page: index, boxes: boxes.slice(0, 40), score });
  });
  const best = found.sort((a, b) => b.score - a.score || b.boxes.length - a.boxes.length)[0];
  const prefix = `/pelo-pagina/${row.id}/`;
  const suffix = ".webp";
  if (!best) {
    // Sin caja exacta: igual se abre la página donde el texto encontró la palabra.
    const textPages = await pagesOf(row);
    const regexes = terms.map((term) => termRegex(term, ""));
    const index = textPages.findIndex((page) => {
      const folded = fold(page);
      return regexes.some((re) => re.test(folded));
    });
    if (index < 0 || !pages.length) return { ok: false };
    return {
      ok: true,
      image: `${prefix}${String(index).padStart(4, "0")}${suffix}`,
      boxes: [],
      page: index,
      pages: pages.length,
      prefix,
      suffix,
    };
  }
  return {
    ok: true,
    image: `${prefix}${String(best.page).padStart(4, "0")}${suffix}`,
    boxes: best.boxes,
    page: best.page,
    pages: pages.length,
    prefix,
    suffix,
  };
}

export function peloPageFile(id: string, page: string): string | null {
  if (!/^(\d{3}|060-Suple)$/.test(id) || !/^\d{4}$/.test(page)) return null;
  return join(peloDataDir(), "pages", id, `${page}.webp`);
}

export { peloPage };
