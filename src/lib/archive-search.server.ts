import { publications, type Publication } from "@/data/publications";
import { noteClause, yearSpan, type Issue } from "@/lib/archive";
import type { SourceOk, SourceResult } from "@/lib/source-search";

const FTS_URL = "https://archive.org/services/search/beta/page_production/";
const META_URL = "https://archive.org/advancedsearch.php";
const TIMEOUT_MS = 15_000;
const CACHE_TTL = 24 * 60 * 60 * 1000;
const HITS_PER_PAGE = 50;

type Kind = "diarios" | "revistas";

type Matcher = {
  pub: Publication;
  collections: Set<string>;
  idPrefixes: string[];
  idExact: Set<string>;
};

const matchers: Matcher[] = publications.map((pub) => {
  const collections = new Set(pub.collections);
  const idPrefixes: string[] = [];
  const idExact = new Set<string>();
  const ids = [...pub.query.matchAll(/identifier:([^\s)]+)/gi)].map((m) => m[1]);
  for (const raw of ids) {
    const id = raw.replace(/\*$/, "");
    if (raw.endsWith("*")) idPrefixes.push(id.toLowerCase());
    else idExact.add(id.toLowerCase());
  }
  if (pub.slug === "el-grafico") {
    idExact.add("result_202611");
    idPrefixes.push("elgrafico", "el-grafico", "elgrafico");
  }
  return { pub, collections, idPrefixes, idExact };
});

function matchPub(identifier: string, collections: string[]): Publication | null {
  const id = identifier.toLowerCase();
  for (const m of matchers) {
    if (collections.some((c) => m.collections.has(c))) return m.pub;
  }
  for (const m of matchers) {
    if (m.idExact.has(id)) return m.pub;
    if (m.idPrefixes.some((p) => id.startsWith(p))) return m.pub;
  }
  return null;
}

function kindOf(pub: Publication): Kind {
  return pub.tags.includes("diarios") ? "diarios" : "revistas";
}

type RawHit = {
  fields?: {
    identifier?: string;
    title?: string;
    collection?: string[];
    page_num?: number;
    publicdate?: string;
    date?: string;
    __href__?: string;
    filename?: string;
  };
  highlight?: { text?: string[] };
  _score?: number;
};

type FtsResponse = {
  response?: {
    body?: {
      hits?: {
        total?: number;
        hits?: RawHit[];
      };
    };
  };
};

const rawCache = new Map<string, { at: number; data: FtsResponse | null }>();

function rawKey(q: string, year: string, page: number): string {
  return `raw|${q}|${year}|${page}`;
}

async function getRawFts(q: string, year: string, page: number): Promise<FtsResponse | null> {
  const clause = noteClause(q);
  if (!clause) return { response: { body: { hits: { total: 0, hits: [] } } } };
  const key = rawKey(q, year, page);
  const hit = rawCache.get(key);
  if (hit && Date.now() - hit.at < CACHE_TTL) return hit.data;
  let userQuery = clause;
  if (year) userQuery += ` year:${year}`;
  const params = new URLSearchParams({
    user_query: userQuery,
    service_backend: "fts",
    hits_per_page: String(HITS_PER_PAGE),
    page: String(page),
  });
  const res = await fetchWithTimeout(`${FTS_URL}?${params}`);
  const data = res?.ok ? ((await res.json()) as FtsResponse) : null;
  rawCache.set(key, { at: Date.now(), data });
  return data;
}

const filteredCache = new Map<string, { at: number; value: SourceOk }>();

function getFiltered(key: string): SourceOk | null {
  const hit = filteredCache.get(key);
  if (!hit || Date.now() - hit.at > CACHE_TTL) return null;
  return hit.value;
}

function setFiltered(key: string, value: SourceOk) {
  filteredCache.set(key, { at: Date.now(), value });
  if (filteredCache.size > 100) {
    const oldest = filteredCache.keys().next().value;
    if (oldest) filteredCache.delete(oldest);
  }
}

async function fetchWithTimeout(url: string, retry = true): Promise<Response | null> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), TIMEOUT_MS);
  try {
    const res = await fetch(url, {
      headers: { Accept: "application/json", "User-Agent": "DiariosYRevistas/1.0" },
      signal: controller.signal,
    });
    clearTimeout(timer);
    if ((res.status === 429 || res.status >= 500) && retry) {
      await new Promise((r) => setTimeout(r, 800));
      return fetchWithTimeout(url, false);
    }
    return res;
  } catch {
    clearTimeout(timer);
    if (retry) {
      await new Promise((r) => setTimeout(r, 800));
      return fetchWithTimeout(url, false);
    }
    return null;
  }
}

function excerptOf(highlight: string[] | undefined): string | undefined {
  if (!highlight?.length) return undefined;
  const text = highlight.slice(0, 2).join(" … ").replace(/\s+/g, " ").trim();
  if (!text) return undefined;
  return text.length > 320 ? text.slice(0, 320) + "…" : text;
}

function dateOf(fields: RawHit["fields"]): string | undefined {
  const raw = fields?.date || fields?.publicdate || "";
  const iso = /^(\d{4}-\d{2}-\d{2})/.exec(raw)?.[1];
  if (iso) return iso;
  const id = fields?.identifier || "";
  const m = /(1[89]\d\d|20\d\d)(\d\d)(\d\d)/.exec(id);
  if (m) return `${m[1]}-${m[2]}-${m[3]}`;
  return undefined;
}

function rowToIssue(hit: RawHit, pub: Publication): Issue {
  const fields = hit.fields || {};
  const id = fields.identifier || "";
  const page = typeof fields.page_num === "number" ? fields.page_num : undefined;
  return {
    id,
    title: fields.title || id,
    date: dateOf(fields),
    collections: fields.collection || [],
    excerpt: excerptOf(hit.highlight?.text),
    page,
    href: fields.__href__ ? `https://archive.org${fields.__href__}` : undefined,
    pubName: pub.name,
    pubSlug: pub.slug,
  };
}

async function searchFts(
  q: string,
  kind: Kind,
  scope: string,
  year: string,
  page: number,
): Promise<SourceOk | null> {
  const data = await getRawFts(q, year, page);
  if (!data) return null;
  const hits = data.response?.body?.hits?.hits || [];
  const total = data.response?.body?.hits?.total || 0;
  const items: Issue[] = [];
  const seen = new Set<string>();
  for (const hit of hits) {
    const fields = hit.fields;
    if (!fields?.identifier) continue;
    const pub = matchPub(fields.identifier, fields.collection || []);
    if (!pub) continue;
    if (kindOf(pub) !== kind) continue;
    if (scope && pub.slug !== scope) continue;
    const key = `${fields.identifier}:${fields.page_num ?? ""}`;
    if (seen.has(key)) continue;
    seen.add(key);
    items.push(rowToIssue(hit, pub));
  }
  const pages = Math.max(1, Math.ceil(total / HITS_PER_PAGE));
  const facetsMap = new Map<string, { id: string; name: string; count: number }>();
  for (const item of items) {
    if (!item.pubSlug) continue;
    const cur = facetsMap.get(item.pubSlug);
    if (cur) cur.count += 1;
    else facetsMap.set(item.pubSlug, { id: item.pubSlug, name: item.pubName || item.pubSlug, count: 1 });
  }
  return {
    ok: true,
    at: Date.now(),
    total,
    page,
    pages,
    items,
    facets: [...facetsMap.values()].sort((a, b) => b.count - a.count),
    aside: undefined,
  };
}

async function searchMeta(
  q: string,
  kind: Kind,
  scope: string,
  year: string,
  page: number,
): Promise<SourceOk | null> {
  const clause = noteClause(q);
  if (!clause) return { ok: true, at: Date.now(), total: 0, page, pages: 0, items: [], facets: [] };
  const relevant = matchers.filter((m) => {
    if (scope && m.pub.slug !== scope) return false;
    if (kindOf(m.pub) !== kind) return false;
    return m.collections.size > 0;
  });
  if (!relevant.length) return { ok: true, at: Date.now(), total: 0, page, pages: 0, items: [], facets: [] };
  const cols = [...new Set(relevant.flatMap((m) => [...m.collections]))];
  const colClause = cols.map((c) => `collection:${c}`).join(" OR ");
  let query = `${clause} AND (${colClause})`;
  if (year) query += ` AND year:${year}`;
  const params = new URLSearchParams();
  params.set("q", query);
  params.append("fl[]", "identifier");
  params.append("fl[]", "title");
  params.append("fl[]", "date");
  params.set("rows", String(HITS_PER_PAGE));
  params.set("page", String(page));
  params.set("output", "json");
  const res = await fetchWithTimeout(`${META_URL}?${params}`);
  if (!res?.ok) return null;
  const data = (await res.json()) as {
    response?: { numFound?: number; docs?: { identifier?: string; title?: string; date?: string }[] };
  };
  const docs = data.response?.docs || [];
  const total = data.response?.numFound || 0;
  const items: Issue[] = [];
  for (const doc of docs) {
    if (!doc.identifier) continue;
    const pub = matchPub(doc.identifier, []);
    if (!pub || kindOf(pub) !== kind || (scope && pub.slug !== scope)) continue;
    items.push({
      id: doc.identifier,
      title: doc.title || doc.identifier,
      date: doc.date?.slice(0, 10),
      collections: [],
      pubName: pub.name,
      pubSlug: pub.slug,
    });
  }
  const pages = Math.max(1, Math.ceil(total / HITS_PER_PAGE));
  return {
    ok: true,
    at: Date.now(),
    total,
    page,
    pages,
    items,
    facets: [],
    aside: "Resultados por título (el texto completo no respondió).",
  };
}

export async function searchArchive(
  kind: Kind,
  input: { q: string; year?: string; until?: string; scope?: string; page?: number },
): Promise<SourceResult> {
  const q = input.q.trim();
  const year = yearSpan(input.year, input.until);
  const scope = input.scope?.trim() || "";
  const page = Math.max(1, Math.floor(input.page || 1));
  const key = `${q}|${kind}|${scope}|${year}|${page}|fts`;
  const cached = getFiltered(key);
  if (cached) return cached;
  const fts = await searchFts(q, kind, scope, year, page);
  if (fts) {
    setFiltered(key, fts);
    return fts;
  }
  const metaKey = `${q}|${kind}|${scope}|${year}|${page}|meta`;
  const metaCached = getFiltered(metaKey);
  if (metaCached) return metaCached;
  const meta = await searchMeta(q, kind, scope, year, page);
  if (meta) {
    setFiltered(metaKey, meta);
    return meta;
  }
  return { ok: false };
}
