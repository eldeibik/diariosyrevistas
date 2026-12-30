import { publications, type Publication } from "@/data/publications";
import { noteClause, searchParts, yearSpan, type Issue } from "@/lib/archive";
import { searchFichaNotes } from "@/lib/ficha-notes.server";
import type { SourceOk, SourceResult } from "@/lib/source-search";
import { diskGet, diskSet } from "@/lib/disk-cache.server";

const FTS_URL = "https://archive.org/services/search/beta/page_production/";
const BE_FTS_URL = "https://be-api.us.archive.org/fts/v1/search";
const META_URL = "https://archive.org/advancedsearch.php";
const TIMEOUT_MS = 22_000;
const NEGATIVE_TTL = 30_000;
const DISK_TTL = 24 * 60 * 60 * 1000;
const CACHE_TTL = 24 * 60 * 60 * 1000;
const HITS_PER_PAGE = 50;

type Kind = "diarios" | "revistas";

type Matcher = {
  pub: Publication;
  collections: Set<string>;
  idPrefixes: string[];
  idContains: string[];
  idExact: Set<string>;
};

const matchers: Matcher[] = publications.map((pub) => {
  const collections = new Set(pub.collections);
  const idPrefixes: string[] = [];
  const idContains: string[] = [];
  const idExact = new Set<string>();
  const ids = [...pub.query.matchAll(/identifier:([^\s)]+)/gi)].map((m) => m[1]);
  for (const raw of ids) {
    const clean = raw.replace(/^\*+|\*+$/g, "").toLowerCase();
    if (!clean) continue;
    if (raw.startsWith("*")) idContains.push(clean);
    else if (raw.endsWith("*")) idPrefixes.push(clean);
    else idExact.add(clean);
  }
  if (pub.slug === "humor-registrado") {
    for (const early of ["humor-n-1-junio-1978", "humor-n-2-julio-1978", "humor-n-3-agosto-1978", "humor-n-4-septiembre-1978", "humor-n-5-octubre-1978", "humor-n-6-noviembre-1978"]) idExact.add(early);
  }
  if (pub.slug === "gente") {
    idPrefixes.push("genten", "gente-n-");
    idExact.add("revista-gente-872");
  }
  if (pub.slug === "el-grafico") {
    idExact.add("result_202611");
    idPrefixes.push("elgrafico", "el-grafico");
  }
  return { pub, collections, idPrefixes, idContains, idExact };
});

function kindOf(pub: Publication): Kind {
  return pub.tags.includes("diarios") ? "diarios" : "revistas";
}

function collectionsForKind(kind: Kind): string[] {
  const seen = new Set<string>();
  for (const m of matchers) {
    if (kindOf(m.pub) !== kind) continue;
    for (const c of m.collections) seen.add(c);
  }
  return [...seen];
}

const KIND_COLLECTIONS: Record<Kind, string[]> = {
  diarios: collectionsForKind("diarios"),
  revistas: collectionsForKind("revistas"),
};

function matchPub(identifier: string, collections: string[]): Publication | null {
  const id = identifier.toLowerCase();
  // Italian magazine "Gente", not the Argentine Revista Gente.
  if (GENTE_EXCLUDED.has(id)) return null;
  if (JUANMARIA_EXCLUDED.has(id)) return null;
  // Original scans replaced on the site by copies uploaded for OCR.
  if (["el-territorio-1962-04-agosto","dreancommodore02","dreancommodore06","dreancommodore08","dreancommodore11","dreancommodore03","dreancommodore09","loaded-99-argentine-video-game-magazine"].includes(id)) return null;
  if (id.startsWith("gazetaministeria")) {
    const gm = matchers.find((m) => m.pub.slug === "gazeta-ministerial");
    if (gm) return gm.pub;
  }
  for (const m of matchers) {
    if (collections.some((c) => m.collections.has(c))) return m.pub;
  }
  for (const m of matchers) {
    if (m.idExact.has(id)) return m.pub;
    if (m.idPrefixes.some((p) => id.startsWith(p))) return m.pub;
    if (m.idContains.some((p) => id.includes(p))) return m.pub;
  }
  return null;
}

function ftsTextClause(raw: string): string {
  const { phrases, words } = searchParts(raw);
  const parts = [...phrases.map((phrase) => `"${phrase}"`), ...words];
  if (!parts.length) return "";
  return parts.length === 1 ? parts[0] : `(${parts.join(" AND ")})`;
}

// Revistas that are not a whole Archive.org collection (Gente is found by title).
const REVISTAS_EXTRA_SCOPE = [
  "(collection:drean-commodore-magazine OR title:\"Drean Commodore 02\" OR title:\"Drean Commodore 03\" OR title:\"Drean Commodore 06\" OR title:\"Drean Commodore 08\" OR title:\"Drean Commodore 09\" OR title:\"Drean Commodore 11\")",
  'title:"Loaded #99"',
  'title:"Gente N"',
  "identifier:revista-gente-872",
  // Revistas uploaded by juan_maria that are not a whole Archive.org collection.
  'title:"Mecanica Popular"',
  'title:"Selecciones"',
  'title:"Que Sucedio"',
  'title:"Humor N"',
  'title:"Humor Registrado"',
  "identifier:dartagnann200novelas",
  "identifier:dartagnan321enero1974",
  // Batch A non-collection revistas/cultura/oficial
  '(title:"Monitor" AND title:"Educacion")',
  '(title:"Fallos de la Corte Suprema" OR title:"Fallos Corte Suprema")',
  '(title:"Revista" AND title:"Tecnica")',
  'title:"Cabildo"',
  'title:"Revista de Arquitectura"',
  'title:"Anales de la Sociedad Científica Argentina"',
  'title:"Bandera Roja"',
  // Batch B
  "(collection:expresoimaginario OR title:\"Expreso Imaginario\")",
  "collection:faithmagazines AND title:\"Esquiu\"",
  "collection:videogamemagazines AND title:\"Club Nintendo\"",
  "collection:taxonomyarchive AND title:\"Entomologica\"",
  "title:\"Mensajero de la Luna\"",
  "title:\"Crono Digital\"",
  "collection:mensmagazines_post70s AND title:\"Playboy Argentina\"",
  "title:\"Corsa\"",
  "title:\"Irrompibles\"",
  "title:\"Replay\"",
  "collection:videogamemagazines AND title:\"PC Juegos\"",
  "title:\"Magic Kids\"",
  "title:\"Revista Somos\"",
  "title:\"Jardin Zoologico\"",
  "title:\"Parabrisas\"",
  "title:\"Todo es Historia\"",
  "title:\"Aeroespacio\"",
  // Pelo ya no viene de Archive.org: sale de revistapelo.com.ar (pelo.server.ts).
  "title:\"Autohistoria\"",
  "title:\"Pronto\"",
  "title:\"Belgranianos\"",
  "title:\"Habitacion Popular\"",
  "title:\"PB Argentina\"",
  "title:\"Hijitus\"",
  // Batch C
  "(title:\"Patoruzito\" OR title:\"Correrias de Patoruzito\")",
  "title:\"Mundo Peronista\"",
  "title:\"Sport\"",
  "title:\"Mundo Deportivo\"",
  "collection:videogamemagazines AND title:\"Loaded\"",
  "title:\"Revista El Club\"",
  "title:\"Cascabel\"",
  "title:\"Piluso\"",
  "title:\"Estrategia\"",
  "title:\"TV Guia\"",
  "title:\"Mistica\"",
  "title:\"Radiofilm\"",
  "title:\"El Descamisado\"",
  "title:\"Paparazzi\"",
  "title:\"Caras\"",
  "title:\"Auto Club\"",
  "title:\"Coche a la Vista\"",
  "title:\"Micro Computacion\"",
  "title:\"Noticias\"",
  "title:\"Anahi\"",
  "title:\"Ases y Motores\"",
  "title:\"Rugir de Motores\"",
  "title:\"Minguito\"",
  "title:\"Militancia\"",
  "title:\"Sudestada\"",
  "title:\"Idilio\"",
  "title:\"Instituto Geografico Argentino\"",
  "title:\"Ciencia Hoy\"",
  "title:\"Siete Dias\"",
  "title:\"Revista de Buenos Aires\"",
  "title:\"Nueva Revista de Buenos Aires\"",
  "(title:\"Anteojito\" OR identifier:RevistaAnteojito* OR identifier:anteojito*)",
  "(collection:LaCancionModerna OR title:\"La Cancion Moderna\")",
  "title:\"Canciones Populares\"",
  "title:\"Automundo\"",
  "(title:\"Locuras de Isidoro\" OR title:\"Isidoro N\")",
  "title:\"Lupin\"",
  "title:\"Folklore\"",
  "title:\"Tio Landru\"",
  "title:\"Armas y Tiro\"",
  "title:\"Para Ti\"",
  "title:\"Primera Plana\"",
  "title:\"Mengano\"",
  "title:\"K 64\"",
];
const DIARIOS_EXTRA_SCOPE = [
  '(title:"El Porteño" AND collection:alanjas-newspaper-collections)',
  '(collection:anarquis-molatino AND title:"La Protesta")',
  // Batch B
  "title:\"La Discusion\"",
  "(collection:lo-nuevo-en-tecnologia-ciencia-y-salud-user-uploads OR title:\"Lo nuevo en\" OR title:\"Ciencia y Tecnica\")",
  "title:\"El Territorio\"",
  "title:\"La Accion\"",
  // Batch C
  "title:\"Clarin Tapas\"",
  "collection:jcbargentina AND title:\"El Centinela\"",
  "title:\"El Popular\"",
];
// Items whose identifier starts like a new publication but belong elsewhere.
const JUANMARIA_EXCLUDED = new Set(["humornegron2suplementosatiricon", "humornachnoten0000vari", "humornonhumornon0000susa"]);
const GENTE_EXCLUDED = new Set(["gente-n.-38-18-09-1981", "gente-n.-47-02-12-1983"]);

function scopedFtsQuery(q: string, cols: string[], year: string, kind?: Kind): string {
  const text = ftsTextClause(q);
  if (!text || !cols.length) return "";
  let colClause = cols.length === 1 ? `collection:${cols[0]}` : `(${cols.map((c) => `collection:${c}`).join(" OR ")})`;
  if (kind === "revistas") colClause = `(${colClause} OR ${REVISTAS_EXTRA_SCOPE.join(" OR ")})`;
  if (kind === "diarios" && DIARIOS_EXTRA_SCOPE.length) colClause = `(${colClause} OR ${DIARIOS_EXTRA_SCOPE.join(" OR ")})`;
  let query = `${colClause} AND ${text}`;
  if (year) query += ` AND year:${year}`;
  return query;
}

type RawHit = {
  _id?: string;
  fields?: {
    identifier?: string | string[];
    title?: string | string[];
    collection?: string[] | string;
    page_num?: unknown;
    publicdate?: string | string[];
    date?: string | string[];
    // be-api.us.archive.org (the fallback when page_production answers 502)
    // prefixes the metadata fields with meta_ and nests page_num as [[n]].
    meta_title?: string | string[];
    meta_collection?: string[] | string;
    meta_date?: string | string[];
    meta_publicdate?: string | string[];
    __href__?: string;
    filename?: string;
  };
  highlight?: { text?: string[] | string };
  _score?: number;
};

type FtsHits = {
  total: number;
  hits: RawHit[];
};

const rawCache = new Map<string, { at: number; data: FtsHits | null }>();
const rawInflight = new Map<string, Promise<FtsHits | null>>();

function rememberRaw(key: string, data: FtsHits | null) {
  rawCache.delete(key);
  rawCache.set(key, { at: Date.now(), data });
  while (rawCache.size > 150) {
    const oldest = rawCache.keys().next().value;
    if (!oldest) break;
    rawCache.delete(oldest);
  }
}

async function fetchWithTimeout(url: string, attempts = 3): Promise<Response | null> {
  for (let attempt = 0; attempt < attempts; attempt += 1) {
    if (attempt) await new Promise((r) => setTimeout(r, 500 * attempt + Math.floor(Math.random() * 250)));
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), TIMEOUT_MS);
    try {
      const res = await fetch(url, {
        headers: { Accept: "application/json", "User-Agent": "DiariosYRevistas/1.0 (hemeroteca argentina)" },
        signal: controller.signal,
      });
      clearTimeout(timer);
      if (res.ok) return res;
      const retry400 =
        res.status === 400 &&
        /HTTP 50\d|backend encountered|timed? ?out|temporar/i.test(await res.clone().text().catch(() => ""));
      if (!(res.status === 429 || res.status >= 500 || retry400)) return res;
    } catch {
      clearTimeout(timer);
    }
  }
  return null;
}

async function getScopedFts(kind: Kind, q: string, year: string, page: number): Promise<FtsHits | null> {
  const cols = KIND_COLLECTIONS[kind];
  const userQuery = scopedFtsQuery(q, cols, year, kind);
  if (!userQuery) return { total: 0, hits: [] };
  const key = `scoped3|${kind}|${userQuery}|${page}`;
  const hit = rawCache.get(key);
  if (hit) {
    const ttl = hit.data ? CACHE_TTL : NEGATIVE_TTL;
    if (Date.now() - hit.at < ttl) return hit.data;
  }
  const pending = rawInflight.get(key);
  if (pending) return pending;
  const job = (async (): Promise<FtsHits | null> => {
    const fromDisk = await diskGet<FtsHits>("raw", key, DISK_TTL);
    if (fromDisk) {
      rememberRaw(key, fromDisk);
      return fromDisk;
    }
    let data: FtsHits | null = null;
    const params = new URLSearchParams({
      user_query: userQuery,
      service_backend: "fts",
      hits_per_page: String(HITS_PER_PAGE),
      page: String(page),
      aggregations: "false",
    });
    const res = await fetchWithTimeout(`${FTS_URL}?${params}`);
    if (res?.ok) {
      try {
        const json = (await res.json()) as { response?: { body?: { hits?: { total?: number; hits?: RawHit[] } } } };
        const bodyHits = json.response?.body?.hits;
        if (bodyHits && typeof bodyHits.total === "number") {
          data = { total: bodyHits.total, hits: bodyHits.hits ?? [] };
        }
      } catch {
        data = null;
      }
    }
    if (!data) {
      const beParams = new URLSearchParams({
        q: userQuery,
        size: String(HITS_PER_PAGE),
        from: String((page - 1) * HITS_PER_PAGE),
      });
      const beRes = await fetchWithTimeout(`${BE_FTS_URL}?${beParams}`, 2);
      if (beRes?.ok) {
        try {
          const json = (await beRes.json()) as { hits?: { total?: number; hits?: RawHit[] } };
          if (json.hits && typeof json.hits.total === "number") {
            data = { total: json.hits.total, hits: json.hits.hits ?? [] };
          }
        } catch {
          data = null;
        }
      }
    }
    rememberRaw(key, data);
    if (data) void diskSet("raw", key, data);
    return data;
  })().finally(() => {
    if (rawInflight.get(key) === job) rawInflight.delete(key);
  });
  rawInflight.set(key, job);
  return job;
}

const filteredCache = new Map<string, { at: number; value: SourceOk; ttl: number }>();
const META_FALLBACK_TTL = 10 * 60 * 1000;

function getFiltered(key: string): SourceOk | null {
  const hit = filteredCache.get(key);
  if (!hit || Date.now() - hit.at > hit.ttl) return null;
  return hit.value;
}

async function getFilteredAny(key: string): Promise<SourceOk | null> {
  const mem = getFiltered(key);
  if (mem) return mem;
  const disk = await diskGet<SourceOk>("search", key, DISK_TTL);
  if (disk?.ok) {
    setFiltered(key, disk);
    return disk;
  }
  return null;
}

function rememberFiltered(key: string, value: SourceOk) {
  setFiltered(key, value);
  void diskSet("search", key, value);
}

const searchInflight = new Map<string, Promise<SourceResult>>();

function setFiltered(key: string, value: SourceOk, ttl = CACHE_TTL) {
  filteredCache.delete(key);
  filteredCache.set(key, { at: Date.now(), value, ttl });
  if (filteredCache.size > 150) {
    const oldest = filteredCache.keys().next().value;
    if (oldest) filteredCache.delete(oldest);
  }
}

function strOf(value: string | string[] | undefined): string {
  if (typeof value === "string") return value;
  if (Array.isArray(value)) return value.find((v): v is string => typeof v === "string") ?? "";
  return "";
}

function listOf(value: string | string[] | undefined): string[] {
  if (typeof value === "string") return [value];
  if (Array.isArray(value)) return value.filter((v): v is string => typeof v === "string");
  return [];
}

function excerptOf(highlight: string[] | string | undefined): string | undefined {
  const list = Array.isArray(highlight) ? highlight : typeof highlight === "string" ? [highlight] : [];
  if (!list.length) return undefined;
  const text = list.slice(0, 2).join(" … ").replace(/\s+/g, " ").trim();
  if (!text) return undefined;
  return text.length > 320 ? text.slice(0, 320) + "…" : text;
}

function collectionsOf(fields: RawHit["fields"]): string[] {
  const direct = listOf(fields?.collection);
  return direct.length ? direct : listOf(fields?.meta_collection);
}

function pageOf(value: unknown): number | undefined {
  const found: number[] = [];
  const walk = (current: unknown) => {
    if (typeof current === "number" && Number.isFinite(current)) found.push(current);
    else if (Array.isArray(current)) current.forEach(walk);
  };
  walk(value);
  const page = found.find((item) => item >= 0);
  return page == null ? undefined : Math.floor(page);
}

function dateOf(fields: RawHit["fields"]): string | undefined {
  const raw = strOf(fields?.date) || strOf(fields?.meta_date) || strOf(fields?.publicdate) || strOf(fields?.meta_publicdate);
  const iso = /^(\d{4}-\d{2}-\d{2})/.exec(raw)?.[1];
  if (iso) return iso;
  const id = strOf(fields?.identifier);
  const m = /(1[89]\d\d|20\d\d)(\d\d)(\d\d)/.exec(id);
  if (m) return `${m[1]}-${m[2]}-${m[3]}`;
  return undefined;
}

function rowToIssue(hit: RawHit, pub: Publication): Issue {
  const fields = hit.fields || {};
  const id = strOf(fields.identifier) || String(hit._id || "").split("|")[0];
  return {
    id,
    title: strOf(fields.title) || strOf(fields.meta_title) || id,
    date: dateOf(fields),
    collections: collectionsOf(fields),
    excerpt: excerptOf(hit.highlight?.text),
    page: pageOf(fields.page_num),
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
  const data = await getScopedFts(kind, q, year, page);
  if (!data) return null;
  const items: Issue[] = [];
  const seen = new Set<string>();
  for (const hit of data.hits) {
    const fields = hit.fields;
    const id = strOf(fields?.identifier) || String(hit._id || "").split("|")[0];
    if (!id) continue;
    const cols = collectionsOf(fields);
    const pub = matchPub(id, cols);
    if (!pub) continue;
    if (kindOf(pub) !== kind) continue;
    if (scope && pub.slug !== scope) continue;
    const rawPage = pageOf(fields?.page_num);
    const key = `${id}:${rawPage ?? ""}`;
    if (seen.has(key)) continue;
    seen.add(key);
    items.push(rowToIssue(hit, pub));
  }
  const pages = Math.max(1, Math.ceil(data.total / HITS_PER_PAGE));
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
    total: data.total,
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
  const text = ftsTextClause(q) || noteClause(q);
  if (!text) return { ok: true, at: Date.now(), total: 0, page, pages: 0, items: [], facets: [] };
  const relevant = matchers.filter((m) => {
    if (scope && m.pub.slug !== scope) return false;
    if (kindOf(m.pub) !== kind) return false;
    return m.collections.size > 0;
  });
  if (!relevant.length) return { ok: true, at: Date.now(), total: 0, page, pages: 0, items: [], facets: [] };
  const cols = [...new Set(relevant.flatMap((m) => [...m.collections]))];
  const colClause = cols.map((c) => `collection:${c}`).join(" OR ");
  let query = `${text} AND (${colClause})`;
  if (year) query += ` AND year:${year}`;
  const params = new URLSearchParams();
  params.set("q", query);
  params.append("fl[]", "identifier");
  params.append("fl[]", "title");
  params.append("fl[]", "date");
  params.append("fl[]", "collection");
  params.set("rows", String(HITS_PER_PAGE));
  params.set("page", String(page));
  params.set("output", "json");
  const res = await fetchWithTimeout(`${META_URL}?${params}`, 2);
  if (!res?.ok) return null;
  const data = (await res.json()) as {
    response?: { numFound?: number; docs?: { identifier?: string; title?: string; date?: string; collection?: string[] | string }[] };
  };
  const docs = data.response?.docs || [];
  const total = data.response?.numFound || 0;
  const items: Issue[] = [];
  for (const doc of docs) {
    if (!doc.identifier) continue;
    const docCols = listOf(doc.collection);
    const pub = matchPub(doc.identifier, docCols);
    if (!pub || kindOf(pub) !== kind || (scope && pub.slug !== scope)) continue;
    items.push({
      id: doc.identifier,
      title: doc.title || doc.identifier,
      date: doc.date?.slice(0, 10),
      collections: docCols,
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

async function searchArchiveUncached(
  kind: Kind,
  input: { q: string; year?: string; until?: string; scope?: string; page?: number },
): Promise<SourceResult> {
  const q = input.q.trim();
  const year = yearSpan(input.year, input.until);
  const scope = input.scope?.trim() || "";
  const page = Math.max(1, Math.floor(input.page || 1));

  // When scoped to a single publication, use searchFichaNotes so both collection
  // and identifier-based publications work identically to /p/<slug>.
  if (scope) {
    const ficha = await searchFichaNotes({ slug: scope, q, year, page, sort: "relevance" });
    if (!ficha.ok) return { ok: false };
    return {
      ok: true,
      at: Date.now(),
      total: ficha.total,
      page: ficha.page,
      pages: ficha.pages,
      items: ficha.items,
      facets: [],
      aside: ficha.notice,
    };
  }

  const key = `v3|${q}|${kind}|${scope}|${year}|${page}|fts`;
  const cached = await getFilteredAny(key);
  if (cached) return cached;
  const fts = await searchFts(q, kind, scope, year, page);
  if (fts) {
    rememberFiltered(key, fts);
    return fts;
  }
  const metaKey = `v3|${q}|${kind}|${scope}|${year}|${page}|meta`;
  const metaCached = await getFilteredAny(metaKey);
  if (metaCached) return metaCached;
  const meta = await searchMeta(q, kind, scope, year, page);
  if (meta) {
    setFiltered(metaKey, meta, META_FALLBACK_TTL);
    return meta;
  }
  return { ok: false };
}

export async function searchArchive(
  kind: Kind,
  input: { q: string; year?: string; until?: string; scope?: string; page?: number },
): Promise<SourceResult> {
  const key = `${kind}|${JSON.stringify([input.q, input.year ?? "", input.until ?? "", input.scope ?? "", input.page ?? 1])}`;
  const pending = searchInflight.get(key);
  if (pending) return pending;
  const job = searchArchiveUncached(kind, input).finally(() => {
    if (searchInflight.get(key) === job) searchInflight.delete(key);
  });
  searchInflight.set(key, job);
  return job;
}
