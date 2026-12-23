import { compareByOrder, type Issue } from "@/lib/archive";

const FTS = "https://be-api.us.archive.org/fts/v1/search";
const WINDOW = 80;
const CAP = 2000;
const CONCURRENCY = 3;
const MULTI_CONCURRENCY = 6;
const TIMEOUT = 10000;
const RETRY_WAIT = 700;
const BUDGET = 18000;
const MULTI_BUDGET = 20000;
const TTL = 10 * 60 * 1000;
export const SORTED_PAGE = 48;

const ID_DATE = /(1[89]\d\d|20\d\d)(\d\d)(\d\d)/;

export type NoteOrder = "oldest" | "newest" | "relevance" | "type";

export type FtsRow = {
  id: string;
  score: number;
  stamp: number;
  issue: Issue;
};

type RawHit = {
  _id?: string;
  _score?: number;
  highlight?: { text?: unknown };
  fields?: Record<string, unknown>;
};

const rawCache = new Map<string, { at: number; rows: FtsRow[] }>();
const inflight = new Map<string, Promise<FtsRow[] | "down" | "rejected">>();

function remember<T>(map: Map<string, { at: number; rows: T[] }>, key: string, rows: T[]) {
  map.delete(key);
  map.set(key, { at: Date.now(), rows });
  if (map.size <= 24) return;
  const oldest = map.keys().next().value;
  if (oldest) map.delete(oldest);
}

function freshRows(key: string): FtsRow[] | null {
  const hit = rawCache.get(key);
  if (!hit || Date.now() - hit.at >= TTL) return null;
  return hit.rows;
}

function firstString(value: unknown): string {
  if (typeof value === "string") return value;
  if (Array.isArray(value)) {
    for (const item of value) {
      const found = firstString(item);
      if (found) return found;
    }
  }
  return "";
}

function asList(value: unknown): string[] {
  if (typeof value === "string") return [value];
  if (Array.isArray(value)) return value.filter((item): item is string => typeof item === "string");
  return [];
}

function pageNumber(value: unknown): number | undefined {
  const found: number[] = [];
  const walk = (current: unknown) => {
    if (typeof current === "number" && Number.isFinite(current)) found.push(current);
    else if (Array.isArray(current)) current.forEach(walk);
  };
  walk(value);
  const page = found.find((item) => item >= 0);
  return page == null ? undefined : Math.floor(page);
}

function excerptFrom(value: unknown): string | undefined {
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

function stampOf(iso: string): number {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(iso);
  if (!match) return 0;
  const month = Number(match[2]);
  const day = Number(match[3]);
  if (month < 1 || month > 12 || day < 1 || day > 31) return 0;
  return Number(match[1]) * 10000 + month * 100 + day;
}

function dateFromId(id: string): string {
  const match = ID_DATE.exec(id);
  if (!match) return "";
  const iso = `${match[1]}-${match[2]}-${match[3]}`;
  return stampOf(iso) ? iso : "";
}

function dateFromFields(fields: Record<string, unknown> | undefined): string {
  const raw = firstString(fields?.date) || firstString(fields?.meta_date);
  const match = /^(\d{4}-\d{2}-\d{2})/.exec(raw);
  if (!match) return "";
  return stampOf(match[1]) ? match[1] : "";
}

function rowFrom(hit: RawHit): FtsRow | null {
  const id = String(hit._id || "").split("|")[0].trim();
  if (!id) return null;
  const fields = hit.fields;
  const iso = dateFromId(id) || dateFromFields(fields);
  const highlight = hit.highlight?.text;
  return {
    id,
    score: typeof hit._score === "number" ? hit._score : 0,
    stamp: iso ? stampOf(iso) : 0,
    issue: {
      id,
      title: firstString(fields?.meta_title) || id,
      date: iso || undefined,
      collections: asList(fields?.meta_collection),
      excerpt: excerptFrom(highlight),
      page: pageNumber(fields?.page_num),
    },
  };
}

async function attempt(query: string, from: number, size: number): Promise<{ total: number; hits: RawHit[] } | "rejected"> {
  const params = new URLSearchParams();
  params.set("q", query);
  params.set("size", String(size));
  params.set("from", String(from));
  const response = await fetch(`${FTS}?${params.toString()}`, {
    headers: {
      Accept: "application/json",
      "User-Agent": "DiariosYRevistas/1.0 (hemeroteca argentina)",
    },
    signal: AbortSignal.timeout(TIMEOUT),
  });
  if (response.status === 400 || response.status === 404 || response.status === 422) return "rejected";
  if (!response.ok) throw new Error(String(response.status));
  const payload = (await response.json()) as { hits?: { total?: number; hits?: RawHit[] } };
  return { total: payload.hits?.total ?? 0, hits: payload.hits?.hits ?? [] };
}

async function once(
  query: string,
  from: number,
  size: number,
  retry: boolean,
): Promise<{ total: number; hits: RawHit[] } | "rejected" | null> {
  try {
    return await attempt(query, from, size);
  } catch {
    if (!retry) return null;
    await new Promise((resolve) => setTimeout(resolve, RETRY_WAIT));
    try {
      return await attempt(query, from, size);
    } catch {
      return null;
    }
  }
}

function dedupe(hits: RawHit[]): FtsRow[] {
  const seen = new Set<string>();
  const rows: FtsRow[] = [];
  for (const hit of hits) {
    const row = rowFrom(hit);
    if (!row || seen.has(row.id)) continue;
    seen.add(row.id);
    rows.push(row);
  }
  return rows;
}

async function fetchAll(query: string): Promise<FtsRow[] | "down" | "rejected"> {
  const started = Date.now();
  let size = WINDOW;
  let first = await once(query, 0, size, true);
  if (first === "rejected") return "rejected";
  if (!first) {
    size = 40;
    first = await once(query, 0, size, false);
    if (first === "rejected") return "rejected";
    if (!first) return "down";
  }
  const need = Math.min(first.total, CAP);
  const offsets: number[] = [];
  for (let from = size; from < need; from += size) offsets.push(from);
  const hits = [...first.hits];
  let cursor = 0;
  const workers = Array.from({ length: Math.min(CONCURRENCY, offsets.length) }, async () => {
    while (cursor < offsets.length && Date.now() - started < BUDGET) {
      const from = offsets[cursor];
      cursor += 1;
      const batch = await once(query, from, size, false);
      if (!batch || batch === "rejected") continue;
      hits.push(...batch.hits);
    }
  });
  if (offsets.length) await Promise.all(workers);
  const rows = dedupe(hits);
  if (!rows.length && first.total > 0) return "down";
  return rows;
}

export async function collectFts(query: string, fresh = false): Promise<FtsRow[] | "down" | "rejected"> {
  if (!fresh) {
    const cached = freshRows(query);
    if (cached) return cached;
    const pending = inflight.get(query);
    if (pending) return pending;
  }
  const job = fetchAll(query)
    .then((rows) => {
      if (Array.isArray(rows)) remember(rawCache, query, rows);
      return rows;
    })
    .finally(() => {
      if (inflight.get(query) === job) inflight.delete(query);
    });
  inflight.set(query, job);
  return job;
}

export async function collectMany(
  queries: string[],
  fresh = false,
): Promise<(FtsRow[] | "down" | "rejected")[]> {
  const out: (FtsRow[] | "down" | "rejected")[] = new Array(queries.length);
  const todo: number[] = [];
  for (let i = 0; i < queries.length; i++) {
    if (!fresh) {
      const cached = freshRows(queries[i]);
      if (cached) {
        out[i] = cached;
        continue;
      }
    }
    todo.push(i);
  }
  if (!todo.length) return out;

  const deadline = Date.now() + MULTI_BUDGET;
  const firsts: ({ total: number; hits: RawHit[] } | "rejected" | null)[] = new Array(queries.length);
  const sizes = new Array<number>(queries.length).fill(WINDOW);
  let cursor = 0;
  const openers = Array.from({ length: Math.min(MULTI_CONCURRENCY, todo.length) }, async () => {
    while (cursor < todo.length && Date.now() < deadline) {
      const index = todo[cursor];
      cursor += 1;
      let size = WINDOW;
      let page = await once(queries[index], 0, size, true);
      if (!page) {
        size = 40;
        page = await once(queries[index], 0, size, false);
      }
      sizes[index] = size;
      firsts[index] = page;
    }
  });
  await Promise.all(openers);

  const hitsOf: RawHit[][] = queries.map(() => []);
  type Job = { index: number; from: number };
  const buckets: Job[][] = [];
  for (const index of todo) {
    const first = firsts[index];
    if (first == null) {
      out[index] = "down";
      continue;
    }
    if (first === "rejected") {
      out[index] = "rejected";
      continue;
    }
    hitsOf[index] = [...first.hits];
    const need = Math.min(first.total, CAP);
    const bucket: Job[] = [];
    for (let from = sizes[index]; from < need; from += sizes[index]) bucket.push({ index, from });
    if (bucket.length) buckets.push(bucket);
  }
  const jobs: Job[] = [];
  let more = true;
  while (more) {
    more = false;
    for (const bucket of buckets) {
      const job = bucket.shift();
      if (!job) continue;
      jobs.push(job);
      more = true;
    }
  }
  const failed = new Set<number>();
  let jobCursor = 0;
  const workers = Array.from({ length: Math.min(MULTI_CONCURRENCY, jobs.length) }, async () => {
    while (jobCursor < jobs.length && Date.now() < deadline) {
      const job = jobs[jobCursor];
      jobCursor += 1;
      const batch = await once(queries[job.index], job.from, sizes[job.index], false);
      if (!batch || batch === "rejected") {
        failed.add(job.index);
        continue;
      }
      hitsOf[job.index].push(...batch.hits);
    }
  });
  if (jobs.length) await Promise.all(workers);
  const skipped = new Set(jobs.slice(jobCursor).map((job) => job.index));

  for (const index of todo) {
    if (out[index]) continue;
    const first = firsts[index];
    const total = first && first !== "rejected" ? first.total : 0;
    const rows = dedupe(hitsOf[index]);
    if (!rows.length && total > 0) {
      out[index] = "down";
      continue;
    }
    out[index] = rows;
    if (!failed.has(index) && !skipped.has(index)) remember(rawCache, queries[index], rows);
  }
  return out;
}

export function orderFts(rows: FtsRow[], order: NoteOrder): FtsRow[] {
  const copy = rows.map((row) => ({ ...row, issue: { ...row.issue } }));
  if (order === "relevance") {
    copy.sort((a, b) => b.score - a.score || a.id.localeCompare(b.id));
    return copy;
  }
  if (order === "type") {
    copy.sort((a, b) => compareByOrder("type")(a.issue, b.issue) || b.score - a.score);
    return copy;
  }
  copy.sort((a, b) => {
    if (a.stamp !== b.stamp) {
      if (!a.stamp) return 1;
      if (!b.stamp) return -1;
      return order === "oldest" ? a.stamp - b.stamp : b.stamp - a.stamp;
    }
    return b.score - a.score || a.id.localeCompare(b.id);
  });
  return copy;
}

export function slicePage<T>(rows: T[], page: number, size = SORTED_PAGE): { page: number; pages: number; items: T[] } {
  const pages = Math.max(1, Math.ceil(rows.length / size));
  const current = Math.min(pages, Math.max(1, Math.floor(page) || 1));
  const start = (current - 1) * size;
  return { page: current, pages, items: rows.slice(start, start + size) };
}
