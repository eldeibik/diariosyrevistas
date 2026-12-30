import { createServerFn } from "@tanstack/react-start";
import { reliableFts } from "@/lib/reliable-fts";
import { collectFts, orderFts, slicePage, type FtsRow, type NoteOrder } from "@/lib/sorted-fts";
import { getPublication, opensFromTheStart, publications } from "@/data/publications";
import { PAGE_SIZE, cleanSpan, collectionNames, compareByOrder, dateStamp, noteClause, sanitizeText, sharesNoteIndex, type Issue, type IssueResult, type IssueSort } from "@/lib/archive";

type SearchInput = {
  scope: string;
  q?: string;
  year?: string;
  page?: number;
  sort?: IssueSort | "";
};

const cache = new Map<string, { at: number; value: IssueResult }>();
const TTL = 3 * 60 * 1000;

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

function scopeQuery(scope: string): { query: string } | { error: string } {
  if (scope === "todo") {
    return { query: publications.map((pub) => `(${pub.query})`).join(" OR ") };
  }
  const pub = getPublication(scope);
  if (!pub) return { error: "Esa publicación no está en el mostrador." };
  return { query: pub.query };
}

function sortField(sort: IssueSort): string {
  // Tie-breaker: most Gente items have no date, and paging a sort with many
  // ties is unstable in Archive.org (items repeat or vanish between pages).
  if (sort === "popular") return "downloads desc, identifier asc";
  if (sort === "oldest") return "date asc, identifier asc";
  return "date desc, identifier asc";
}

export const searchIssues = createServerFn({ method: "GET" })
  .validator((input: SearchInput) => input)
  .handler(async ({ data }): Promise<IssueResult> => {
    const scoped = scopeQuery(data.scope);
    if ("error" in scoped) return { ok: false, message: scoped.error };

    const page = Math.min(200, Math.max(1, Math.floor(data.page || 1)));
    const year = cleanSpan(data.year);
    const text = sanitizeText(data.q || "");
    const pub = data.scope === "todo" ? undefined : getPublication(data.scope);
    const sort: IssueSort =
      data.sort || (pub && !pub.dated ? "popular" : pub && opensFromTheStart(pub) ? "oldest" : "newest");

    if (data.scope === "el-grafico") {
      const { graficoIssuePage } = await import("./el-grafico.server");
      return graficoIssuePage({ year, text, page, sort });
    }

    if (data.scope === "pelo") {
      const { peloIssuePage } = await import("./pelo.server");
      return peloIssuePage({ year, text, page, sort });
    }

    let q = `(${scoped.query}) AND mediatype:texts`;
    if (year) q += ` AND year:${year}`;
    if (text) {
      const words = text.split(/\s+/).filter(Boolean);
      if (words.length) q += ` AND title:(${words.join(" AND ")})`;
    }

    const key = `${q}|${page}|${sort}`;
    const hit = cache.get(key);
    if (hit && Date.now() - hit.at < TTL) return hit.value;

    const params = new URLSearchParams();
    params.set("q", q);
    params.append("fl[]", "identifier");
    params.append("fl[]", "title");
    params.append("fl[]", "date");
    params.append("fl[]", "collection");
    params.set("rows", String(PAGE_SIZE));
    params.set("page", String(page));
    params.set("output", "json");
    params.append("sort[]", sortField(sort));

    try {
      const response = await fetch(`https://archive.org/advancedsearch.php?${params.toString()}`, {
        headers: {
          Accept: "application/json",
          "User-Agent": "DiariosYRevistas/1.0 (hemeroteca argentina)",
        },
        signal: AbortSignal.timeout(18000),
      });
      if (!response.ok) {
        return { ok: false, message: "Archive.org no respondió. Probá de nuevo en un momento." };
      }
      const payload = (await response.json()) as {
        response?: { numFound?: number; docs?: Record<string, unknown>[] };
      };
      const docs = payload.response?.docs ?? [];
      const total = payload.response?.numFound ?? 0;
      const seen = new Set<string>();
      const items: Issue[] = [];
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
      const value: IssueResult = {
        ok: true,
        total,
        page,
        pages: Math.max(1, Math.ceil(total / PAGE_SIZE)),
        items,
      };
      cache.set(key, { at: Date.now(), value });
      if (cache.size > 80) {
        const oldest = cache.keys().next().value;
        if (oldest) cache.delete(oldest);
      }
      return value;
    } catch {
      return { ok: false, message: "No se pudo hablar con Archive.org. La conexión tardó demasiado." };
    }
  });

const NOTE_CHUNK = 10;

type NoteHit = {
  score: number;
  issue: Issue;
};

export type YearCount = { year: number; count: number };

export type NoteSource = {
  query: string;
  total: number;
  fetched: number;
  hits: NoteHit[];
  failed: boolean;
  years: YearCount[];
  other: number;
};

function noteParts(scope: string): string[] | { error: string } {
  if (scope !== "todo") {
    const pub = getPublication(scope);
    if (!pub) return { error: "Esa publicación no está en el mostrador." };
    return [pub.query];
  }
  const terms: string[] = [];
  const extras: string[] = [];
  for (const pub of publications) {
    const names = collectionNames(pub.query);
    if (names) {
      for (const name of names) terms.push(`collection:${name}`);
      continue;
    }
    if (pub.slug === "drean-commodore") {
      terms.push("collection:drean-commodore-magazine");
      extras.push("(title:\"Drean Commodore 02\" OR title:\"Drean Commodore 03\" OR title:\"Drean Commodore 06\" OR title:\"Drean Commodore 08\" OR title:\"Drean Commodore 09\" OR title:\"Drean Commodore 11\")");
      continue;
    }
    if (pub.slug === "gente") {
      // Title-scoped: quoted identifier lists miss most Gente issues in the FTS index.
      extras.push('(title:"Gente N" OR identifier:revista-gente-872)');
      continue;
    }
    if (/^identifier:[A-Za-z0-9_-]+\*$/.test(pub.query)) {
      extras.push(pub.query);
      continue;
    }
    if (/^identifier:[A-Za-z0-9_-]+$/.test(pub.query)) terms.push(pub.query);
  }
  const parts: string[] = [];
  for (let index = 0; index < terms.length; index += NOTE_CHUNK) {
    const chunk = terms.slice(index, index + NOTE_CHUNK);
    parts.push(chunk.length === 1 ? chunk[0] : `(${chunk.join(" OR ")})`);
  }
  return [...parts, ...extras];
}

function ftsQuery(part: string, clause: string, year = ""): string {
  const scope = /\s/.test(part) && !part.startsWith("(") ? `(${part})` : part;
  return `!L ${scope} ${clause}${year ? ` AND year:${year}` : ""}`;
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
  const flat = highlights
    .slice(0, 2)
    .join(" … ")
    .replace(/\s+/g, " ")
    .trim();
  if (!flat) return undefined;
  if (flat.length <= 280) return flat;
  let cut = flat.slice(0, 280);
  const open = cut.split("{{{").length - 1;
  const close = cut.split("}}}").length - 1;
  if (open > close) cut += "}}}";
  return `${cut.trim()}…`;
}

async function mapPool<T, R>(items: T[], limit: number, task: (item: T) => Promise<R>): Promise<R[]> {
  const out: R[] = new Array(items.length);
  let cursor = 0;
  const workers = Array.from({ length: Math.min(limit, items.length) }, async () => {
    while (cursor < items.length) {
      const index = cursor;
      cursor += 1;
      out[index] = await task(items[index]);
    }
  });
  await Promise.all(workers);
  return out;
}

const FTS_TIMEOUT = 32000;

async function fetchNotes(
  query: string,
  from: number,
  size: number,
  timeout = FTS_TIMEOUT,
): Promise<{ total: number; hits: NoteHit[]; years: YearCount[]; other: number; collections: { key: string; count: number }[] } | null> {
  const started = Date.now();
  const left = () => timeout - (Date.now() - started);
  const attempt = async (): Promise<{ total: number; hits: NoteHit[]; years: YearCount[]; other: number; collections: { key: string; count: number }[] } | null> => {
    const budget = left();
    if (budget < 200) return null;
    const params = new URLSearchParams();
    params.set("q", query);
    params.set("size", String(size));
    params.set("from", String(from));
    params.set("scroll", "false");
    const response = await fetch(`https://be-api.us.archive.org/ia-pub-fts-api?${params.toString()}`, {
      headers: {
        Accept: "application/json",
        "User-Agent": "DiariosYRevistas/1.0 (hemeroteca argentina)",
      },
      signal: AbortSignal.timeout(budget),
    });
    if (!response.ok) return null;
    const payload = (await response.json()) as {
      hits?: { total?: number; hits?: Record<string, unknown>[] };
      aggregations?: {
        "top-year"?: { sum_other_doc_count?: number; buckets?: { key?: number | string; doc_count?: number }[] };
        "top-collection"?: { buckets?: { key?: number | string; doc_count?: number }[] };
      };
    };
    const rows = payload.hits?.hits ?? [];
    const hits: NoteHit[] = [];
    for (const row of rows) {
      const fields = (row.fields ?? {}) as Record<string, unknown>;
      const id = firstString(fields.identifier);
      if (!id) continue;
      const date = firstString(fields.meta_date);
      const highlight = (row.highlight ?? {}) as { text?: unknown };
      const page = pageNumber(fields.page_num);
      hits.push({
        score: typeof row._score === "number" ? row._score : 0,
        issue: {
          id,
          title: firstString(fields.meta_title) || id,
          date: date || undefined,
          collections: asList(fields.meta_collection),
          excerpt: excerptFrom(highlight.text),
          page,
        },
      });
    }
    const years: YearCount[] = [];
    for (const bucket of payload.aggregations?.["top-year"]?.buckets ?? []) {
      const year = Number(bucket.key);
      const count = Number(bucket.doc_count);
      if (year >= 1700 && year <= 2100 && count > 0) years.push({ year, count });
    }
    const total = payload.hits?.total ?? hits.length;
    const collections: { key: string; count: number }[] = [];
    for (const bucket of payload.aggregations?.["top-collection"]?.buckets ?? []) {
      const key = String(bucket.key ?? "");
      const count = Number(bucket.doc_count);
      if (key && count > 0) collections.push({ key, count });
    }
    return {
      total,
      hits,
      years,
      other: Number(payload.aggregations?.["top-year"]?.sum_other_doc_count) || 0,
      collections,
    };
  };

  try {
    const first = await attempt();
    if (first || Date.now() - started >= 2500 || left() < 1000) return first;
  } catch {
    if (Date.now() - started >= 2500 || left() < 1000) return null;
  }
  try {
    return await attempt();
  } catch {
    return null;
  }
}

const NOTE_WINDOW = 50;

export async function gatherNotes(
  clause: string,
  range?: { start: number; end: number },
  year = "",
): Promise<{ hits: NoteHit[]; failed: number; parts: number; total: number; sources: NoteSource[] }> {
  const parts = noteParts("todo");
  if ("error" in parts || !parts.length) return { hits: [], failed: 0, parts: 0, total: 0, sources: [] };
  const start = range?.start ?? 0;
  const end = Math.min(parts.length, range?.end ?? parts.length);
  const queries = parts.slice(start, end).map((part) => ftsQuery(part, clause, year));
  const settled = await Promise.allSettled(queries.map((query) => fetchNotes(query, 0, NOTE_WINDOW, 8000)));
  const batches = settled.map((row) => (row.status === "fulfilled" ? row.value : null));
  return packNotes(queries, batches, parts.length);
}

export async function moreNotes(pending: { query: string; from: number }[]): Promise<NoteSource[]> {
  const settled = await Promise.allSettled(pending.map((row) => fetchNotes(row.query, row.from, NOTE_WINDOW, 8000)));
  return pending.map((row, index) => sourceOf(row.query, row.from, settled[index]?.status === "fulfilled" ? settled[index].value : null));
}

function sourceOf(query: string, from: number, batch: { total: number; hits: NoteHit[]; years: YearCount[]; other?: number } | null): NoteSource {
  if (!batch) return { query, total: 0, fetched: from, hits: [], failed: true, years: [], other: 0 };
  return {
    query,
    total: batch.total,
    fetched: from + batch.hits.length,
    hits: batch.hits,
    failed: false,
    years: from === 0 ? batch.years : [],
    other: from === 0 ? batch.other || 0 : 0,
  };
}

function packNotes(
  queries: string[],
  batches: ({ total: number; hits: NoteHit[]; years: YearCount[]; other?: number } | null)[],
  parts: number,
): { hits: NoteHit[]; failed: number; parts: number; total: number; sources: NoteSource[] } {
  const sources = queries.map((query, index) => sourceOf(query, 0, batches[index]));
  const hits: NoteHit[] = [];
  let failed = 0;
  let total = 0;
  const seen = new Set<string>();
  for (const source of sources) {
    if (source.failed) {
      failed += 1;
      continue;
    }
    total += source.total;
    for (const row of source.hits) {
      if (seen.has(row.issue.id)) continue;
      seen.add(row.issue.id);
      hits.push(row);
    }
  }
  return { hits, failed, parts, total, sources };
}

export type NoteSurvey = {
  slug: string;
  scope: string;
  query: string;
  count: number;
  years: YearCount[];
  other: number;
  reliable: boolean;
};

const collectionOwner = new Map<string, (typeof publications)[number]>();
for (const pub of publications) {
  const names = collectionNames(pub.query) ?? [];
  for (const name of names) collectionOwner.set(name.toLowerCase(), pub);
  for (const name of pub.collections) collectionOwner.set(name.toLowerCase(), pub);
}

export async function pressWordSearch(
  clause: string,
  year = "",
  withHits = true,
): Promise<{ hits: NoteHit[]; failed: number; parts: number; total: number; sources: NoteSource[]; surveys: NoteSurvey[] }> {
  const parts = noteParts("todo");
  if ("error" in parts || !parts.length) {
    return { hits: [], failed: 0, parts: 0, total: 0, sources: [], surveys: [] };
  }
  const settled = await Promise.allSettled(
    parts.map((part) => fetchNotes(ftsQuery(part, clause, year), 0, withHits ? 50 : 1, 12000)),
  );
  const hits: NoteHit[] = [];
  const sources: NoteSource[] = [];
  const surveys: NoteSurvey[] = [];
  const seen = new Set<string>();
  let failed = 0;
  let total = 0;
  settled.forEach((row, index) => {
    const query = ftsQuery(parts[index], clause, year);
    const batch = row.status === "fulfilled" ? row.value : null;
    if (!batch) {
      failed += 1;
      sources.push({ query, total: 0, fetched: 0, hits: [], failed: true, years: [], other: 0 });
      return;
    }
    sources.push({
      query,
      total: batch.total,
      fetched: batch.hits.length,
      hits: batch.hits,
      failed: false,
      years: batch.years,
      other: batch.other || 0,
    });
    total += batch.total;
    for (const bucket of batch.collections ?? []) {
      const pub = collectionOwner.get(bucket.key.toLowerCase());
      if (!pub) continue;
      const existing = surveys.find((survey) => survey.slug === pub.slug);
      if (existing) existing.count += bucket.count;
      else {
        surveys.push({
          slug: pub.slug,
          scope: pub.query,
          query,
          count: bucket.count,
          years: [],
          other: 0,
          reliable: false,
        });
      }
    }
    for (const hit of batch.hits) {
      if (seen.has(hit.issue.id)) continue;
      seen.add(hit.issue.id);
      hits.push(hit);
    }
  });
  return { hits, failed, parts: parts.length, total, sources, surveys };
}

function stampOf(issue: Issue): number {
  return dateStamp(issue.date, `${issue.id} ${issue.title}`);
}

export async function issuesFromSurveys(
  surveys: NoteSurvey[],
  order: "newest" | "oldest",
  limit: number,
  clause = "",
  deadline = Date.now() + 18000,
): Promise<Issue[]> {
  const withYears = surveys.filter((survey) => survey.years.length);
  const trusted = withYears.filter((survey) => survey.reliable);
  const dated = trusted.length ? trusted : withYears;
  if (!dated.length) return [];
  const listedEdge = (survey: NoteSurvey) => {
    const years = survey.years.map((bucket) => bucket.year);
    return order === "oldest" ? Math.min(...years) : Math.max(...years);
  };
  const edges = new Map<string, number>();
  for (const survey of dated) {
    if (!survey.other) edges.set(survey.slug, listedEdge(survey));
  }
  const known = [...edges.values()];
  const hidden = dated.filter((survey) => survey.other > 0);
  let hiddenScope = "";
  if (hidden.length) {
    const listed = hidden.map(listedEdge);
    const boundary = known.length
      ? order === "oldest"
        ? Math.min(...known)
        : Math.max(...known)
      : order === "oldest"
        ? Math.min(...listed)
        : Math.max(...listed);
    const span = order === "oldest" ? `[1700 TO ${boundary - 1}]` : `[${boundary + 1} TO 2030]`;
    const earlier = boundary > 1700 && boundary < 2030;
    if (
      clause &&
      earlier &&
      ((order === "oldest" && boundary - 1 >= 1700) || (order === "newest" && boundary + 1 <= 2030))
    ) {
      const scope = hidden.map((survey) => (survey.scope.startsWith("(") ? survey.scope : `(${survey.scope})`)).join(" OR ");
      hiddenScope = scope;
      const kept = hidden[0].query.includes(" AND year:") ? hidden[0].query.slice(hidden[0].query.indexOf(" AND year:")) : "";
      const outside = await fetchNotes(`${ftsQuery(`(${scope})`, clause, span)}${kept}`, 0, 1, 8000);
      const inside = (outside?.years ?? []).map((bucket) => bucket.year).filter((year) =>
        order === "oldest" ? year < boundary : year > boundary,
      );
      if (inside.length) {
        const found = order === "oldest" ? Math.min(...inside) : Math.max(...inside);
        edges.set("hidden", found);
      }
    }
  }
  for (const survey of hidden) {
    if (!edges.has(survey.slug)) edges.set(survey.slug, listedEdge(survey));
  }

  const years = new Set<number>();
  const hiddenEdge = edges.get("hidden");
  if (hiddenEdge) years.add(hiddenEdge);
  for (const survey of dated) {
    const edge = edges.get(survey.slug) ?? listedEdge(survey);
    years.add(edge);
    for (const bucket of survey.years) years.add(bucket.year);
  }
  const sequence = [...years].sort((a, b) => (order === "oldest" ? a - b : b - a));
  const hits: NoteHit[] = [];
  let fetchedYears = 0;
  const takeYear = async (year: number) => {
    const due = dated.filter((survey) => {
      const edge = edges.get(survey.slug) ?? listedEdge(survey);
      const listed = survey.years.map((bucket) => bucket.year);
      if (listed.includes(year) || year === edge) return true;
      if (!survey.other) return false;
      if (order === "oldest") return year >= edge && year < Math.min(...listed);
      return year <= edge && year > Math.max(...listed);
    });
    if (due.length) {
      const batches = await mapPool(due, 4, (survey) => fetchNotes(`${survey.query} AND year:${year}`, 0, 50, 8000));
      return batches.flatMap((batch) => batch?.hits ?? []);
    }
    if (year === hiddenEdge && hiddenScope && clause) {
      const kept = hidden[0]?.query.includes(" AND year:") ? hidden[0].query.slice(hidden[0].query.indexOf(" AND year:")) : "";
      const batch = await fetchNotes(`${ftsQuery(`(${hiddenScope})`, clause, String(year))}${kept}`, 0, 50, 8000);
      return batch?.hits ?? [];
    }
    return [];
  };
  for (let index = 0; index < sequence.length && fetchedYears < 8 && Date.now() < deadline; index += 3) {
    const slice = sequence.slice(index, index + 3);
    const groups = await Promise.all(slice.map((year) => takeYear(year)));
    groups.forEach((group) => hits.push(...group));
    fetchedYears += slice.length;
    const ranked = hits
      .map((hit) => stampOf(hit.issue))
      .filter((stamp) => stamp > 0)
      .sort((a, b) => (order === "oldest" ? a - b : b - a));
    if (ranked.length >= limit) {
      const boundary = Math.floor(ranked[limit - 1] / 10000);
      const last = slice[slice.length - 1];
      if (order === "oldest" ? last > boundary : last < boundary) break;
    }
    if (hits.length > limit * 4) break;
  }
  const seen = new Set<string>();
  const items: Issue[] = [];
  for (const row of hits) {
    const key = `${row.issue.id}:${row.issue.page ?? ""}`;
    if (seen.has(key)) continue;
    seen.add(key);
    items.push(row.issue);
  }
  items.sort(compareByOrder(order));
  return items.slice(0, limit);
}

async function yearTotal(query: string, from: number, to: number): Promise<number | null> {
  const batch = await fetchNotes(`${query} AND year:[${from} TO ${to}]`, 0, 1);
  return batch ? batch.total : null;
}

async function firstYear(query: string, low: number, high: number): Promise<number | null> {
  while (low < high) {
    const mid = Math.floor((low + high) / 2);
    const found = await yearTotal(query, low, mid);
    if (found === null) return null;
    if (found > 0) high = mid;
    else low = mid + 1;
  }
  return low;
}

async function lastYear(query: string, low: number, high: number): Promise<number | null> {
  while (low < high) {
    const mid = Math.ceil((low + high) / 2);
    const found = await yearTotal(query, mid, high);
    if (found === null) return null;
    if (found > 0) low = mid;
    else high = mid - 1;
  }
  return low;
}

async function fetchYear(queries: string[], year: number): Promise<NoteHit[]> {
  const groups = await mapPool(queries, 2, async (query) => {
    const hits: NoteHit[] = [];
    const first = await fetchNotes(`${query} AND year:${year}`, 0, 48);
    if (!first?.hits.length) return hits;
    hits.push(...first.hits);
    const pages = Math.min(5, Math.ceil(first.total / 48));
    for (let index = 1; index < pages; index += 1) {
      const batch = await fetchNotes(`${query} AND year:${year}`, index * 48, 48);
      if (!batch?.hits.length) break;
      hits.push(...batch.hits);
    }
    return hits;
  });
  return groups.flat();
}

export async function issuesByDate(
  sources: { query: string; years: YearCount[]; other?: number }[],
  order: "newest" | "oldest",
  limit: number,
): Promise<Issue[]> {
  const deadline = Date.now() + 18000;
  const prepared = await mapPool(sources.filter((source) => source.years.length), 3, async (source) => {
    const listed = source.years.map((bucket) => bucket.year);
    const edgeListed = order === "oldest" ? Math.min(...listed) : Math.max(...listed);
    const hidden = source.other == null || source.other > 0;
    if (!hidden || Date.now() > deadline) return { ...source, edge: edgeListed };
    const span = order === "oldest" ? [1700, edgeListed - 1] : [edgeListed + 1, 2030];
    if (span[0] > span[1]) return { ...source, edge: edgeListed };
    const outside = await fetchNotes(`${source.query} AND year:[${span[0]} TO ${span[1]}]`, 0, 1);
    if (!outside?.total || !outside.years.length) return { ...source, edge: edgeListed };
    const seen = order === "oldest" ? Math.min(...outside.years.map((bucket) => bucket.year)) : Math.max(...outside.years.map((bucket) => bucket.year));
    if (!outside.other || Date.now() > deadline) return { ...source, edge: seen };
    const rest = order === "oldest" ? [span[0], seen - 1] : [seen + 1, span[1]];
    if (rest[0] > rest[1] || Date.now() > deadline) return { ...source, edge: seen };
    const deeper = order === "oldest" ? await firstYear(source.query, rest[0], rest[1]) : await lastYear(source.query, rest[0], rest[1]);
    return { ...source, edge: deeper ?? seen };
  });
  const edges = prepared.map((source) => source.edge).filter((year) => Number.isFinite(year));
  if (!edges.length) return [];
  let year = order === "oldest" ? Math.min(...edges) : Math.max(...edges);
  const hits: NoteHit[] = [];
  for (let step = 0; step < 16 && hits.length < limit && Date.now() < deadline; step += 1) {
    const queries = prepared
      .filter((source) => {
        const listed = source.years.map((bucket) => bucket.year);
        if (listed.includes(year)) return true;
        if (source.other === 0) return false;
        if (order === "oldest") return year >= source.edge && year < Math.min(...listed);
        return year <= source.edge && year > Math.max(...listed);
      })
      .map((source) => source.query);
    if (queries.length) hits.push(...(await fetchYear(queries, year)));
    year += order === "oldest" ? 1 : -1;
  }
  const seen = new Set<string>();
  const items: Issue[] = [];
  for (const row of hits) {
    const key = `${row.issue.id}:${row.issue.page ?? ""}`;
    if (seen.has(key)) continue;
    seen.add(key);
    items.push(row.issue);
  }
  items.sort(compareByOrder(order));
  return items.slice(0, limit);
}

const noteSortCache = new Map<string, { at: number; rows: FtsRow[] }>();
const NOTE_SORT_TTL = 10 * 60 * 1000;

export const searchNotes = createServerFn({ method: "GET" })
  .validator((input: { scope: string; q?: string; page?: number; year?: string; sort?: string }) => input)
  .handler(async ({ data }): Promise<IssueResult> => {
    const clause = noteClause(data.q || "");
    if (!clause) return { ok: false, message: "Escribí una palabra de al menos dos letras." };
    const year = cleanSpan(data.year);
    const order: NoteOrder = data.sort === "oldest" || data.sort === "newest" || data.sort === "type" ? data.sort : "relevance";
    if (getPublication(data.scope)) {
      const { searchFichaNotes } = await import("./ficha-notes.server");
      return searchFichaNotes({
        slug: data.scope,
        q: data.q || "",
        year,
        page: Math.max(1, Math.floor(data.page || 1)),
        sort: order,
      });
    }
    const page = Math.min(42, Math.max(1, Math.floor(data.page || 1)));
    const parts = noteParts(data.scope);
    if ("error" in parts) return { ok: false, message: parts.error };
    if (!parts.length) {
      return { ok: false, message: "Esa publicación no tiene texto para buscar." };
    }
    const queries = parts.map((part) => ftsQuery(part, clause, year));
    const cacheKey = `${order}|${queries.join(" || ")}`;
    const saved = noteSortCache.get(cacheKey);
    let ordered = saved && Date.now() - saved.at < NOTE_SORT_TTL ? saved.rows : null;
    if (!ordered) {
      const merged = new Map<string, FtsRow>();
      let down = 0;
      for (const query of queries) {
        const rows = await collectFts(query);
        if (rows === "down") {
          down += 1;
          continue;
        }
        if (rows === "rejected") continue;
        for (const row of rows) if (!merged.has(row.id)) merged.set(row.id, row);
      }
      if (!merged.size && down > 0) {
        return { ok: false, message: "El índice de texto no contestó. Probá de nuevo en un momento." };
      }
      ordered = orderFts([...merged.values()], order);
      noteSortCache.delete(cacheKey);
      noteSortCache.set(cacheKey, { at: Date.now(), rows: ordered });
      if (noteSortCache.size > 24) {
        const oldest = noteSortCache.keys().next().value;
        if (oldest) noteSortCache.delete(oldest);
      }
    }
    const slice = slicePage(ordered, page);
    return {
      ok: true,
      total: ordered.length,
      page: slice.page,
      pages: slice.pages,
      items: slice.items.map((row) => row.issue),
    };
  });

