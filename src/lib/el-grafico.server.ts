import rows from "@/data/el-grafico.json";
import { getPublication, norm } from "@/data/publications";
import { PAGE_SIZE, dateStamp, noteClause, yearHit, type Issue, type IssueResult, type IssueSort } from "@/lib/archive";
import { SORTED_PAGE, slicePage, type FtsRow } from "@/lib/sorted-fts";

type GraficoRow = {
  id: string;
  title: string;
  date?: string;
  n: number;
  cover: string;
  href: string;
};

const localRows = rows as GraficoRow[];
const cache = new Map<string, { at: number; items: Issue[]; notice?: string }>();
const TTL = 10 * 60 * 1000;
const FAIL_TTL = 45 * 1000;

function localNumber(issue: Issue): number {
  if (!issue.id.startsWith("grafico:")) return 0;
  const n = Number(issue.id.split(":")[2]);
  return Number.isFinite(n) ? n : 0;
}

function archiveNumber(issue: Issue): number {
  const titled = issue.title.match(/n[°ºo.]?\s*(\d{1,5})/i);
  if (titled) return Number(titled[1]);
  const dashed = issue.id.toLowerCase().match(/-n-(\d{1,5})(?:-|$)/);
  if (dashed) return Number(dashed[1]);
  const glued = issue.id.toLowerCase().match(/elgrafico(\d{3,5})$/);
  if (glued) return Number(glued[1]);
  return 0;
}

function issueNumber(issue: Issue): number {
  return issue.id.startsWith("grafico:") ? localNumber(issue) : archiveNumber(issue);
}

function byDate(direction: "oldest" | "newest") {
  const sign = direction === "oldest" ? 1 : -1;
  return (a: Issue, b: Issue) => {
    const as = dateStamp(a.date, a.title);
    const bs = dateStamp(b.date, b.title);
    if (!as && bs) return 1;
    if (as && !bs) return -1;
    if (as !== bs) return as < bs ? -sign : sign;
    const an = issueNumber(a);
    const bn = issueNumber(b);
    if (an !== bn) return an < bn ? -sign : sign;
    return a.title.localeCompare(b.title, "es");
  };
}

function asText(value: unknown): string {
  if (typeof value === "string") return value;
  if (Array.isArray(value)) return value.filter((item) => typeof item === "string").join(" ");
  return "";
}

function asList(value: unknown): string[] {
  if (typeof value === "string") return [value];
  if (Array.isArray(value)) return value.filter((item): item is string => typeof item === "string");
  return [];
}

async function archiveIssues(year: string, text: string, sort: IssueSort): Promise<Issue[] | null> {
  const pub = getPublication("el-grafico");
  if (!pub) return null;
  let q = `(${pub.query}) AND mediatype:texts`;
  if (year) q += ` AND year:${year}`;
  if (text) {
    const words = text.split(/\s+/).filter(Boolean);
    if (words.length) q += ` AND title:(${words.join(" AND ")})`;
  }
  const items: Issue[] = [];
  const seen = new Set<string>();
  let total = Number.POSITIVE_INFINITY;
  for (let page = 1; items.length < total && items.length < 400 && page <= 6; page += 1) {
    const params = new URLSearchParams();
    params.set("q", q);
    params.append("fl[]", "identifier");
    params.append("fl[]", "title");
    params.append("fl[]", "date");
    params.append("fl[]", "collection");
    params.set("rows", "100");
    params.set("page", String(page));
    params.set("output", "json");
    params.append("sort[]", sort === "popular" ? "downloads desc" : "date asc");
    const response = await fetch(`https://archive.org/advancedsearch.php?${params.toString()}`, {
      headers: {
        Accept: "application/json",
        "User-Agent": "DiariosYRevistas/1.0 (hemeroteca argentina)",
      },
      signal: AbortSignal.timeout(8000),
    });
    if (!response.ok) return items.length ? items : null;
    const payload = (await response.json()) as {
      response?: { numFound?: number; docs?: Record<string, unknown>[] };
    };
    const docs = payload.response?.docs ?? [];
    total = payload.response?.numFound ?? docs.length;
    if (!docs.length) break;
    for (const doc of docs) {
      const id = asText(doc.identifier);
      if (!id || seen.has(id)) continue;
      seen.add(id);
      const date = asText(doc.date);
      items.push({
        id,
        title: asText(doc.title) || id,
        date: date || undefined,
        collections: asList(doc.collection),
      });
    }
  }
  return items;
}

function localIssues(year: string, text: string): Issue[] {
  const needle = norm(text);
  return localRows
    .filter((row) => {
      if (year && !(row.date || "").startsWith(year)) return false;
      if (needle && !norm(`${row.title} ${row.date || ""}`).includes(needle)) return false;
      return true;
    })
    .map((row) => ({
      id: row.id,
      title: row.title,
      date: row.date || undefined,
      collections: [],
      image: row.cover,
      href: row.href,
    }));
}

export async function graficoIssuePage(input: {
  year: string;
  text: string;
  page: number;
  sort: IssueSort;
}): Promise<IssueResult> {
  const page = Math.min(200, Math.max(1, Math.floor(input.page || 1)));
  const key = `${input.year}|${input.text}|${input.sort}`;
  const hit = cache.get(key);
  if (hit && Date.now() - hit.at < (hit.notice ? FAIL_TTL : TTL)) {
    return slice(hit.items, page, hit.notice);
  }
  const local = localIssues(input.year, input.text);
  let archive: Issue[] | null = null;
  try {
    archive = await archiveIssues(input.year, input.text, input.sort);
  } catch {
    archive = null;
  }
  const taken = new Set((archive ?? []).map(archiveNumber).filter((n) => n > 0));
  const extra = local.filter((issue) => {
    if (!issue.id.startsWith("grafico:main:")) return true;
    const n = localNumber(issue);
    return !n || !taken.has(n);
  });
  const merged = [...(archive ?? []), ...extra];
  const items =
    input.sort === "popular" ? [...(archive ?? []), ...[...extra].sort(byDate("newest"))] : merged.sort(byDate(input.sort === "oldest" ? "oldest" : "newest"));
  const notice = archive ? undefined : "Archive.org no contestó. Estos números abren el PDF.";
  cache.set(key, { at: Date.now(), items, notice });
  if (cache.size > 24) {
    const oldest = cache.keys().next().value;
    if (oldest) cache.delete(oldest);
  }
  return slice(items, page, notice);
}

const FTS = "https://be-api.us.archive.org/fts/v1/search";
const BIG_IDS = ["20250128_20250128_1354", "1468-1947"];
const NOTE_WINDOW = 80;
const NOTE_CONCURRENCY = 5;
const NOTE_TIMEOUT = 20000;
const NOTE_BUDGET = 45000;
const NOTE_TTL = 10 * 60 * 1000;
const ID_TTL = 10 * 60 * 1000;

type RawHit = {
  _id?: string;
  _score?: number;
  highlight?: { text?: unknown };
  fields?: Record<string, unknown>;
};

const idCache = { at: 0, ids: [] as string[] };
const noteCache = new Map<string, { at: number; rows: FtsRow[]; complete: boolean }>();
const noteInflight = new Map<string, Promise<FtsRow[] | "down">>();

function textOf(value: unknown): string {
  if (typeof value === "string") return value;
  if (Array.isArray(value)) {
    for (const item of value) {
      const found = textOf(item);
      if (found) return found;
    }
  }
  return "";
}

function noteExcerpt(value: unknown): string | undefined {
  const highlights = Array.isArray(value)
    ? value.filter((item): item is string => typeof item === "string")
    : typeof value === "string"
      ? [value]
      : [];
  const flat = highlights.slice(0, 2).join(" … ").replace(/\s+/g, " ").trim();
  if (!flat) return undefined;
  if (flat.length <= 280) return flat;
  let cut = flat.slice(0, 280);
  const open = cut.split("{{{").length - 1;
  const close = cut.split("}}}").length - 1;
  if (open > close) cut += "}}}";
  return `${cut.trim()}…`;
}

function pdfStem(value: string): string {
  return value.replace(/\.pdf$/i, "").replace(/_text$/i, "").trim();
}

function describeFile(stem: string, fields: Record<string, unknown> | undefined): { year: number; number: number; date?: string; title: string } {
  const yearNum = /^(\d{4})-(\d{1,5})$/.exec(stem);
  if (yearNum) {
    const year = Number(yearNum[1]);
    const number = Number(yearNum[2]);
    return { year, number, date: String(year), title: `Nº ${number}` };
  }
  const numYear = /^0*(\d{1,5})\s*-\s*((?:19|20)\d{2})$/.exec(stem);
  if (numYear) {
    const number = Number(numYear[1]);
    const year = Number(numYear[2]);
    return { year, number, date: String(year), title: `Nº ${number}` };
  }
  const isoName = /^(\d{4})-(\d{2})-(\d{2})/.exec(stem);
  if (isoName) {
    const year = Number(isoName[1]);
    const month = Number(isoName[2]);
    const day = Number(isoName[3]);
    const date = month >= 1 && month <= 12 && day >= 1 && day <= 31 ? `${isoName[1]}-${isoName[2]}-${isoName[3]}` : String(year);
    const late = stem.match(/(\d{3,5})(?!.*\d)/);
    const number = late ? Number(late[1]) : 0;
    return { year, number, date, title: number ? `Nº ${number}` : stem };
  }
  const metaTitle = textOf(fields?.meta_title);
  const titled = `${metaTitle} ${stem}`.match(/n[°ºo.]?\s*(\d{1,5})/i);
  const number = titled ? Number(titled[1]) : 0;
  const metaDate = /^(\d{4}-\d{2}-\d{2})/.exec(textOf(fields?.meta_date));
  if (metaDate && `${stem} ${metaTitle}`.includes(metaDate[1].slice(0, 4))) {
    return {
      year: Number(metaDate[1].slice(0, 4)),
      number,
      date: metaDate[1],
      title: number ? `Nº ${number}` : metaTitle || stem,
    };
  }
  const yearText = stem.match(/((?:18|19|20)\d{2})/);
  const metaYear = Number(textOf(fields?.meta_year));
  const year = yearText ? Number(yearText[1]) : metaYear >= 1800 && metaYear <= 2100 ? metaYear : 0;
  return { year, number, date: year ? String(year) : undefined, title: number ? `Nº ${number}` : metaTitle || stem };
}

function fileStamp(date: string | undefined, year: number): number {
  const iso = /^(\d{4})-(\d{2})-(\d{2})$/.exec(date || "");
  if (iso) {
    const month = Number(iso[2]);
    const day = Number(iso[3]);
    if (month >= 1 && month <= 12 && day >= 1 && day <= 31) return Number(iso[1]) * 10000 + month * 100 + day;
  }
  if (year >= 1800 && year <= 2100) return year * 10000 + 101;
  return 0;
}

function rowId(identifier: string, stem: string): string {
  let salt = 0;
  for (let i = 0; i < identifier.length; i++) salt = (salt + identifier.charCodeAt(i) * (i + 1)) % 1000;
  return `eg:${salt}:${stem.replace(/\s+/g, " ").slice(0, 80)}`;
}

async function advancedIds(q: string): Promise<string[]> {
  const ids: string[] = [];
  let total = Number.POSITIVE_INFINITY;
  for (let page = 1; ids.length < total && page <= 20; page += 1) {
    const params = new URLSearchParams();
    params.set("q", q);
    params.append("fl[]", "identifier");
    params.set("rows", "100");
    params.set("page", String(page));
    params.set("output", "json");
    const response = await fetch(`https://archive.org/advancedsearch.php?${params.toString()}`, {
      headers: { Accept: "application/json", "User-Agent": "DiariosYRevistas/1.0 (hemeroteca argentina)" },
      signal: AbortSignal.timeout(12000),
    });
    if (!response.ok) break;
    const payload = (await response.json()) as { response?: { numFound?: number; docs?: { identifier?: string }[] } };
    const docs = payload.response?.docs ?? [];
    total = payload.response?.numFound ?? docs.length;
    if (!docs.length) break;
    for (const doc of docs) {
      const id = textOf(doc.identifier);
      if (id) ids.push(id);
    }
    if (docs.length < 100) break;
  }
  return ids;
}

async function graficoIdentifiers(): Promise<string[]> {
  if (idCache.ids.length && Date.now() - idCache.at < ID_TTL) return idCache.ids;
  const pub = getPublication("el-grafico");
  const [added, loose] = await Promise.all([
    advancedIds("identifier:elgrafico-*").catch(() => [] as string[]),
    advancedIds(pub?.query || "identifier:elgrafico-*").catch(() => [] as string[]),
  ]);
  const ids = [...new Set([...BIG_IDS, ...added, ...loose])];
  idCache.at = Date.now();
  idCache.ids = ids;
  return ids;
}

function identifierQuery(clause: string, ids: string[]): string {
  const parts = ids.map((id) => `identifier:"${id.replace(/"/g, "")}"`);
  if (parts.length === 1) return `${clause} AND ${parts[0]}`;
  return `${clause} AND (${parts.join(" OR ")})`;
}

async function ftsPage(q: string, from: number, size: number): Promise<{ total: number; hits: RawHit[] } | "rejected" | null> {
  const params = new URLSearchParams();
  params.set("q", q);
  params.set("size", String(size));
  params.set("from", String(from));
  try {
    const response = await fetch(`${FTS}?${params.toString()}`, {
      headers: { Accept: "application/json", "User-Agent": "DiariosYRevistas/1.0 (hemeroteca argentina)" },
      signal: AbortSignal.timeout(NOTE_TIMEOUT),
    });
    if (response.status === 400 || response.status === 404 || response.status === 422) return "rejected";
    if (!response.ok) return null;
    const payload = (await response.json()) as { hits?: { total?: number; hits?: RawHit[] } };
    return { total: payload.hits?.total ?? 0, hits: payload.hits?.hits ?? [] };
  } catch {
    return null;
  }
}

async function fetchHits(query: string, deadline: number): Promise<{ hits: RawHit[]; complete: boolean } | "rejected" | "down"> {
  let size = NOTE_WINDOW;
  let first = await ftsPage(query, 0, size);
  if (!first) first = await ftsPage(query, 0, size);
  if (first === "rejected") return "rejected";
  if (!first) {
    size = 40;
    first = await ftsPage(query, 0, size);
    if (first === "rejected") return "rejected";
    if (!first) return "down";
  }
  const hits = [...first.hits];
  const offsets: number[] = [];
  for (let from = size; from < first.total; from += size) offsets.push(from);
  let cursor = 0;
  let failed = false;
  const workers = Array.from({ length: Math.min(NOTE_CONCURRENCY, offsets.length) }, async () => {
    while (cursor < offsets.length && Date.now() < deadline) {
      const from = offsets[cursor];
      cursor += 1;
      let batch = await ftsPage(query, from, size);
      if (!batch) batch = await ftsPage(query, from, 40);
      if (!batch || batch === "rejected") {
        failed = true;
        continue;
      }
      hits.push(...batch.hits);
    }
  });
  if (offsets.length) await Promise.all(workers);
  return { hits, complete: !failed && cursor >= offsets.length };
}

function rowsFromHits(hits: RawHit[], allowed: Set<string>): FtsRow[] {
  const grouped = new Map<string, FtsRow>();
  for (const hit of hits) {
    const fields = hit.fields;
    const identifier = textOf(fields?.identifier) || String(hit._id || "").split("|")[0];
    if (!allowed.has(identifier)) continue;
    const stem = pdfStem(textOf(fields?.file_basename));
    if (!identifier || !stem) continue;
    const key = `${identifier}/${stem}`;
    const score = typeof hit._score === "number" ? hit._score : 0;
    const current = grouped.get(key);
    if (current && current.score >= score) continue;
    const described = describeFile(stem, fields);
    const date = described.date;
    grouped.set(key, {
      id: rowId(identifier, stem),
      score,
      stamp: fileStamp(date, described.year),
      issue: {
        id: rowId(identifier, stem),
        title: described.title,
        date,
        collections: [],
        excerpt: noteExcerpt(hit.highlight?.text),
        href: `https://archive.org/download/${encodeURIComponent(identifier)}/${encodeURIComponent(stem)}.pdf`,
        pubSlug: "el-grafico",
        pubName: "El Gráfico",
      },
    });
  }
  return [...grouped.values()];
}

async function loadGraficoNotes(clause: string): Promise<FtsRow[] | "down"> {
  const saved = noteCache.get(clause);
  if (saved && Date.now() - saved.at < (saved.complete ? NOTE_TTL : 60 * 1000)) return saved.rows;
  const pending = noteInflight.get(clause);
  if (pending) return pending;
  const job = (async (): Promise<FtsRow[] | "down"> => {
    const ids = await graficoIdentifiers();
    const rest = ids.filter((id) => !BIG_IDS.includes(id));
    const chunks: string[][] = [BIG_IDS];
    let bucket: string[] = [];
    let length = 0;
    for (const id of rest) {
      const piece = `identifier:"${id}"`.length + 4;
      if (bucket.length && length + piece > 1100) {
        chunks.push(bucket);
        bucket = [];
        length = 0;
      }
      bucket.push(id);
      length += piece;
    }
    if (bucket.length) chunks.push(bucket);
    const deadline = Date.now() + NOTE_BUDGET;
    const batches = await Promise.all(chunks.map((chunk) => fetchHits(identifierQuery(clause, chunk), deadline)));
    if (batches.every((batch) => batch === "down" || batch === "rejected")) return "down";
    const hits: RawHit[] = [];
    let complete = true;
    for (const batch of batches) {
      if (!batch || batch === "down" || batch === "rejected") {
        complete = false;
        continue;
      }
      hits.push(...batch.hits);
      if (!batch.complete) complete = false;
    }
    const rows = rowsFromHits(hits, new Set(ids));
    if (!rows.length && !complete) return "down";
    noteCache.set(clause, { at: Date.now(), rows, complete });
    if (noteCache.size > 12) {
      const oldest = noteCache.keys().next().value;
      if (oldest) noteCache.delete(oldest);
    }
    return rows;
  })().finally(() => {
    if (noteInflight.get(clause) === job) noteInflight.delete(clause);
  });
  noteInflight.set(clause, job);
  return job;
}

export async function graficoNoteRows(clause: string): Promise<FtsRow[] | "down"> {
  if (!clause) return [];
  return loadGraficoNotes(clause);
}

function orderedNotes(rows: FtsRow[], year: string, sort: string): FtsRow[] {
  const filtered = year ? rows.filter((row) => yearHit(row.issue.date, year)) : rows;
  const copy = filtered.map((row) => ({ ...row, issue: { ...row.issue } }));
  if (sort === "oldest" || sort === "newest") {
    const sign = sort === "oldest" ? 1 : -1;
    copy.sort((a, b) => {
      if (!a.stamp && b.stamp) return 1;
      if (a.stamp && !b.stamp) return -1;
      if (a.stamp !== b.stamp) return a.stamp < b.stamp ? -sign : sign;
      const an = Number(/^Nº\s+(\d+)/.exec(a.issue.title)?.[1] || 0);
      const bn = Number(/^Nº\s+(\d+)/.exec(b.issue.title)?.[1] || 0);
      if (an !== bn) return an < bn ? -sign : sign;
      return b.score - a.score;
    });
    return copy;
  }
  copy.sort((a, b) => b.score - a.score || a.id.localeCompare(b.id));
  return copy;
}

export async function searchGraficoNotes(input: { q: string; year: string; page: number; sort: string }): Promise<IssueResult> {
  const clause = noteClause(input.q);
  if (!clause) return { ok: false, message: "Escribí una palabra de al menos dos letras." };
  const loaded = await loadGraficoNotes(clause);
  if (loaded === "down") return { ok: false, message: "El índice de texto no contestó. Probá de nuevo en un momento." };
  const saved = noteCache.get(clause);
  const ordered = orderedNotes(loaded, input.year, input.sort);
  const slice = slicePage(ordered, input.page, SORTED_PAGE);
  return {
    ok: true,
    total: ordered.length,
    page: slice.page,
    pages: slice.pages,
    items: slice.items.map((row) => row.issue),
    notice: saved && !saved.complete ? "Llegó solo una parte. Volvé a buscar para completar." : undefined,
  };
}

function slice(items: Issue[], page: number, notice?: string): IssueResult {
  const pages = Math.max(1, Math.ceil(items.length / PAGE_SIZE));
  const current = Math.min(page, pages);
  const start = (current - 1) * PAGE_SIZE;
  return {
    ok: true,
    total: items.length,
    page: current,
    pages,
    items: items.slice(start, start + PAGE_SIZE),
    notice,
  };
}
