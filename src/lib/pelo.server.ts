import { existsSync, statSync } from "node:fs";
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
    .split(/[^\p{L}\p{N}]+/u)
    .filter(Boolean)
    .map((part) => escapeRe(part))
    .join("[^\\p{L}\\p{N}]+");
  return new RegExp("(?<![\\p{L}\\p{N}])" + body, flags + "u");
}

/** Cambia cuando se sincronizan nuevos números, para no servir búsquedas viejas. */
export function peloDataVersion(): string {
  const root = peloDataDir();
  return ["text", "boxes"]
    .map((name) => {
      try {
        const st = statSync(join(root, name));
        return String(st.mtimeMs) + ":" + String(st.ctimeMs);
      } catch {
        return "0";
      }
    })
    .join("|");
}

function joinHyphens(text: string): string {
  return text.replace(/(\p{L})-\s*\n\s*(\p{L})/gu, "$1$2");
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
  const flat = joinHyphens(pageText).replace(/\s+/g, " ").trim();
  if (!flat) return "";

  // Buscar sin distinguir tildes y resaltar sobre el texto original.
  let folded = "";
  const starts: number[] = [];
  const ends: number[] = [];
  for (let i = 0; i < flat.length; ) {
    const cp = flat.codePointAt(i)!;
    let end = i + (cp > 0xffff ? 2 : 1);
    while (end < flat.length && /\p{M}/u.test(flat[end])) end += 1;
    const part = fold(flat.slice(i, end));
    folded += part;
    for (let k = 0; k < part.length; k++) {
      starts.push(i);
      ends.push(end);
    }
    i = end;
  }

  const matches: { start: number; end: number; term: number }[] = [];
  terms.forEach((term, index) => {
    for (const m of folded.matchAll(termRegex(term, "g"))) {
      if (!m[0]) continue;
      matches.push({ start: starts[m.index], end: ends[m.index + m[0].length - 1], term: index });
    }
  });
  matches.sort((a, b) => a.start - b.start || b.end - a.end);

  // Preferir la frase junta o el fragmento que contiene más palabras buscadas.
  let at = matches.length ? matches[0].start : 0;
  const quoted = matches.find((m) => /[^\p{L}\p{N}]/u.test(terms[m.term]));
  const joined = terms.length > 1 ? termRegex(terms.join(" "), "").exec(folded) : null;
  if (joined) at = starts[joined.index];
  else if (quoted) at = quoted.start;
  else if (matches.length && terms.length > 1) {
    const frequency = terms.map((_, index) => matches.filter((m) => m.term === index).length);
    const rarest = frequency.reduce(
      (best, count, index) => (count > 0 && (best < 0 || count < frequency[best]) ? index : best),
      -1,
    );
    const candidates = matches.filter((m) => m.term === rarest).slice(0, 20);
    let best = -1;
    for (const candidate of candidates) {
      const left = Math.max(0, candidate.start - 70);
      const present = new Set<number>();
      for (const m of matches) {
        if (m.start >= left + 280) break;
        if (m.start >= left && m.end <= left + 280) present.add(m.term);
      }
      if (present.size > best) {
        best = present.size;
        at = candidate.start;
      }
    }
  }

  let start = Math.max(0, at - 70);
  let stop = Math.min(flat.length, start + 280);
  if (start > 0 && /[\uDC00-\uDFFF]/.test(flat[start])) start -= 1;
  if (stop < flat.length && stop > 0 && /[\uDC00-\uDFFF]/.test(flat[stop])) stop -= 1;

  const ranges: [number, number][] = [];
  for (const match of matches) {
    if (match.end <= start || match.start >= stop) continue;
    const left = Math.max(start, match.start);
    const right = Math.min(stop, match.end);
    const last = ranges[ranges.length - 1];
    if (last && left <= last[1]) last[1] = Math.max(last[1], right);
    else ranges.push([left, right]);
  }
  let slice = "";
  let cursor = start;
  for (const [left, right] of ranges) {
    slice += flat.slice(cursor, left) + "{{{" + flat.slice(left, right) + "}}}";
    cursor = right;
  }
  slice += flat.slice(cursor, stop);
  if (start > 0) slice = "…" + slice;
  if (stop < flat.length) slice += "…";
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
    const foldedPages = pages.map((page) => joinHyphens(fold(page)));
    const whole = foldedPages.join("\n");
    if (!regexes.every((re) => ((re.lastIndex = 0), re.test(whole)))) continue;
    let bestPage = 0;
    let bestScore = -1;
    let total = 0;
    const phraseRegex = terms.length > 1 ? termRegex(terms.join(" "), "") : null;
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
      const phraseScore = phraseRegex && phraseRegex.test(page) ? 100000 : 0;
      const score = phraseScore + present * 1000 + Math.min(count, 999);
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
  const termParts = terms.map((term) => term.split(/[^\p{L}\p{N}]+/u).map(plain).filter(Boolean));
  if (!termParts.some((parts) => parts.length)) return { ok: false };
  const clue = new Set(
    excerpt
      .replace(/\{\{\{|\}\}\}/g, " ")
      .split(/[^\p{L}\p{N}]+/u)
      .map(plain)
      .filter((word) => word.length >= 3),
  );
  type Box = { x: number; y: number; w: number; h: number };
  const found: { page: number; boxes: Box[]; present: number; phrase: boolean; score: number }[] = [];
  const sequence = termParts.flat();

  pages.forEach((page, index) => {
    const tokens = page.words.map((word) => plain(word[0]));
    const valid = page.words.map((_, i) => i).filter((i) => tokens[i]);
    const validBox = (i: number) => {
      const [, , , w, h] = page.words[i];
      return w > 0 && h > 0 && w <= 0.9 && h <= 0.5;
    };
    const matchesAt = (position: number, parts: string[]): number[] | null => {
      if (!parts.length || position + parts.length > valid.length) return null;
      const result: number[] = [];
      for (let k = 0; k < parts.length; k++) {
        const i = valid[position + k];
        const token = tokens[i];
        const needle = parts[k];
        const last = k === parts.length - 1;
        const hit = token === needle || (last && needle.length >= 3 && token.startsWith(needle));
        if (!hit) return null;
        result.push(i);
      }
      return result;
    };

    const groups = termParts.map((parts) => {
      const group = new Set<number>();
      for (let pos = 0; pos < valid.length; pos++) {
        let match = matchesAt(pos, parts);
        if (!match && parts.length === 1 && pos + 1 < valid.length) {
          // Palabra cortada con guion al final de una línea.
          const i = valid[pos];
          const j = valid[pos + 1];
          if (/[-‐]$/.test(page.words[i][0]) && parts[0].length > tokens[i].length &&
              (tokens[i] + tokens[j]).startsWith(parts[0])) match = [i, j];
        }
        if (match) for (const i of match) if (validBox(i)) group.add(i);
      }
      return [...group];
    });
    const present = groups.filter((group) => group.length).length;
    if (!present) return;

    const phraseAt: number[] = [];
    if (sequence.length > 1) {
      for (let pos = 0; pos < valid.length && phraseAt.length < 40; pos++) {
        const match = matchesAt(pos, sequence);
        if (match && match.every(validBox)) phraseAt.push(...match);
      }
    }

    // Reservar lugar para cada término antes de completar con palabras repetidas.
    const selected = new Set<number>();
    const add = (i: number) => {
      if (selected.size < 40) selected.add(i);
    };
    phraseAt.slice(0, 20).forEach(add);
    const longest = Math.max(...groups.map((group) => group.length));
    for (let k = 0; k < longest && selected.size < 40; k++) {
      for (const group of groups) if (k < group.length) add(group[k]);
    }
    const boxes = [...selected].sort((a, b) => a - b).map((i) => {
      const [, x, y, w, h] = page.words[i];
      return { x, y, w, h };
    });
    const hay = new Set(tokens);
    let score = 0;
    for (const word of clue) if (hay.has(word)) score += 1;
    found.push({ page: index, boxes, present, phrase: phraseAt.length > 0, score });
  });

  const best = found.sort(
    (a, b) =>
      Number(b.phrase) - Number(a.phrase) ||
      b.present - a.present ||
      b.score - a.score ||
      b.boxes.length - a.boxes.length,
  )[0];
  const prefix = "/pelo-pagina/" + row.id + "/";
  const suffix = ".webp";
  if (!best) {
    // Sin caja exacta: igual se abre la página donde el texto encontró la palabra.
    const textPages = await pagesOf(row);
    const regexes = terms.map((term) => termRegex(term, ""));
    const index = textPages.findIndex((page) => {
      const folded = joinHyphens(fold(page));
      return regexes.some((re) => re.test(folded));
    });
    if (index < 0 || !pages.length) return { ok: false };
    return {
      ok: true,
      image: prefix + String(index).padStart(4, "0") + suffix,
      boxes: [],
      page: index,
      pages: pages.length,
      prefix,
      suffix,
    };
  }
  return {
    ok: true,
    image: prefix + String(best.page).padStart(4, "0") + suffix,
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
