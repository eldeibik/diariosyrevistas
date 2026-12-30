import { gunzipSync } from "node:zlib";
import { getPublication } from "@/data/publications";
import { collectionNames, noteClause, searchParts, yearHit, type Issue, type IssueResult } from "@/lib/archive";
import { SORTED_PAGE, slicePage, type FtsRow } from "@/lib/sorted-fts";
import { diskGet, diskSet } from "@/lib/disk-cache.server";

const FTS = "https://be-api.us.archive.org/fts/v1/search";
const WINDOW = 80;
const CONCURRENCY = 4;
// Página/12-sized collections can take 10-20 s to answer a two-word query.
const TIMEOUT = 25000;
const TRIES = 4;
const TTL = 10 * 60 * 1000;
const ID_TTL = 30 * 60 * 1000;
const GENTE_EXCLUDED = new Set(["gente-n.-38-18-09-1981", "gente-n.-47-02-12-1983"]);
const GRAFICO_IDS = ["20250128_20250128_1354", "1468-1947", "result_202611"];

const MONTHS: Record<string, number> = {
  enero: 1,
  febrero: 2,
  marzo: 3,
  abril: 4,
  mayo: 5,
  junio: 6,
  julio: 7,
  agosto: 8,
  septiembre: 9,
  setiembre: 9,
  octubre: 10,
  noviembre: 11,
  diciembre: 12,
};

type RawHit = {
  _id?: string;
  _score?: number;
  highlight?: { text?: unknown };
  fields?: Record<string, unknown>;
};

type Dated = {
  year: number;
  number: number;
  date?: string;
  title: string;
};

const idCache = new Map<string, { at: number; ids: string[] }>();
const noteCache = new Map<string, { at: number; rows: FtsRow[] }>();
const inflight = new Map<string, Promise<FtsRow[]>>();

function textOf(value: unknown): string {
  if (typeof value === "string") return value;
  if (typeof value === "number" && Number.isFinite(value)) return String(value);
  if (Array.isArray(value)) {
    for (const item of value) {
      const found = textOf(item);
      if (found) return found;
    }
  }
  return "";
}

function wait(ms: number) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

function excerptOf(value: unknown): string | undefined {
  const highlights = Array.isArray(value)
    ? value.filter((item): item is string => typeof item === "string")
    : typeof value === "string"
      ? [value]
      : [];
  const flat = highlights.slice(0, 2).join(" … ").replace(/\s+/g, " ").trim();
  if (!flat) return undefined;
  if (flat.length <= 280) return flat;
  let cut = flat.slice(0, 280);
  if (cut.split("{{{").length > cut.split("}}}").length) cut += "}}}";
  return `${cut.trim()}…`;
}

function pdfStem(value: string): string {
  return value.replace(/\.pdf$/i, "").replace(/_text$/i, "").replace(/_hocr_searchtext.*$/i, "").trim();
}

function validIso(year: number, month: number, day: number): string {
  if (year < 1700 || year > 2100 || month < 1 || month > 12 || day < 1 || day > 31) return "";
  return `${year}-${String(month).padStart(2, "0")}-${String(day).padStart(2, "0")}`;
}

function isoText(value: string): string {
  const match = /^(\d{4})-(\d{2})-(\d{2})/.exec(value);
  if (!match) return "";
  return validIso(Number(match[1]), Number(match[2]), Number(match[3]));
}

function compactDate(value: string): string {
  const match = value.match(/(1[89]\d{2}|20\d{2})(\d{2})(\d{2})/);
  if (!match) return "";
  return validIso(Number(match[1]), Number(match[2]), Number(match[3]));
}

function spanishDate(value: string): string {
  const text = value
    .toLowerCase()
    .normalize("NFD")
    .replace(/\p{M}/gu, "");
  const match = text.match(
    /(\d{1,2})(?:\s+de)?\s+(enero|febrero|marzo|abril|mayo|junio|julio|agosto|septiembre|setiembre|octubre|noviembre|diciembre)(?:\s+de)?\s+((?:17|18|19|20)\d{2})/,
  );
  if (!match) return "";
  return validIso(Number(match[3]), MONTHS[match[2]] || 0, Number(match[1]));
}

function yearIn(value: string): number {
  const match = value.match(/(17|18|19|20)\d{2}/);
  return match ? Number(match[0]) : 0;
}

function issueNumber(value: string): number {
  const match = value.match(/n[°ºo.]?\s*(\d{1,5})/i);
  return match ? Number(match[1]) : 0;
}

function stemDate(stem: string): Dated | null {
  const bracket = /(\d{3,5})\s*\[(\d{2})-(\d{2})-(\d{2})\]/.exec(stem);
  if (bracket) {
    const number = Number(bracket[1]);
    const day = Number(bracket[2]);
    const month = Number(bracket[3]);
    const yy = Number(bracket[4]);
    const year = yy >= 19 ? 1900 + yy : 2000 + yy;
    return { year, number, date: validIso(year, month, day) || String(year), title: `Nº ${number}` };
  }
  const yearNum = /^(\d{4})-(\d{1,5})$/.exec(stem);
  if (yearNum) {
    const year = Number(yearNum[1]);
    const number = Number(yearNum[2]);
    if (year < 1700 || year > 2100) return null;
    return { year, number, date: String(year), title: `Nº ${number}` };
  }
  const numYear = /^0*(\d{1,5})\s*-\s*((?:17|18|19|20)\d{2})$/.exec(stem);
  if (numYear) {
    const number = Number(numYear[1]);
    const year = Number(numYear[2]);
    return { year, number, date: String(year), title: `Nº ${number}` };
  }
  const iso = /^(\d{4})-(\d{2})-(\d{2})/.exec(stem);
  if (iso) {
    const date = validIso(Number(iso[1]), Number(iso[2]), Number(iso[3])) || String(Number(iso[1]));
    const late = stem.match(/(\d{3,5})(?!.*\d)/);
    const number = late ? Number(late[1]) : 0;
    return { year: Number(iso[1]), number, date, title: number ? `Nº ${number}` : stem };
  }
  return null;
}

function looksBundled(stem: string): boolean {
  return (
    /^\d{4}-\d{1,5}$/.test(stem) ||
    /^0*\d{1,5}\s*-\s*(?:17|18|19|20)\d{2}$/.test(stem) ||
    /\d{3,5}\s*\[\d{2}-\d{2}-\d{2}\]/.test(stem)
  );
}

function describe(
  identifier: string,
  stem: string,
  fields: Record<string, unknown> | undefined,
  bundled: boolean,
  spanTo: number,
): Dated {
  const fromFile = stemDate(stem);
  if (bundled && fromFile && (fromFile.year <= spanTo || fromFile.year < 2020)) return fromFile;
  const metaTitle = textOf(fields?.meta_title) || textOf(fields?.title);
  const named = `${metaTitle} ${stem} ${identifier}`;
  const number = issueNumber(named);
  const metaDate = isoText(textOf(fields?.meta_date) || textOf(fields?.date));
  const metaYear = Number(textOf(fields?.meta_year) || textOf(fields?.year));
  const usable = (year: number) => year >= 1700 && year <= 2100 && (named.includes(String(year)) || year < 2020 || year <= spanTo);
  if (metaDate && usable(Number(metaDate.slice(0, 4)))) {
    return { year: Number(metaDate.slice(0, 4)), number, date: metaDate, title: metaTitle || identifier };
  }
  const fromId = compactDate(identifier);
  if (fromId && !GRAFICO_IDS.includes(identifier)) {
    return { year: Number(fromId.slice(0, 4)), number, date: fromId, title: metaTitle || identifier };
  }
  const spoken = spanishDate(named);
  if (spoken) return { year: Number(spoken.slice(0, 4)), number, date: spoken, title: metaTitle || identifier };
  const namedYear = yearIn(metaTitle) || yearIn(stem);
  if (namedYear) return { year: namedYear, number, date: String(namedYear), title: metaTitle || identifier };
  if (usable(metaYear)) return { year: metaYear, number, date: String(metaYear), title: metaTitle || identifier };
  return { year: 0, number, title: metaTitle || stem || identifier };
}

function stampOf(date: string | undefined, year: number): number {
  const iso = isoText(date || "");
  if (iso) return Number(iso.slice(0, 4)) * 10000 + Number(iso.slice(5, 7)) * 100 + Number(iso.slice(8, 10));
  if (year >= 1700 && year <= 2100) return year * 10000 + 101;
  return 0;
}

function pdfFile(identifier: string, stem: string): string {
  const path = stem.split("/").map((part) => encodeURIComponent(part)).join("/");
  return `https://archive.org/download/${encodeURIComponent(identifier)}/${path}.pdf`;
}

function rowKey(identifier: string, stem: string, bundled: boolean): string {
  if (!bundled) return identifier;
  let salt = 0;
  for (let i = 0; i < identifier.length; i++) salt = (salt + identifier.charCodeAt(i) * (i + 1)) % 1000;
  return `pdf:${salt}:${stem.replace(/\s+/g, " ").slice(0, 80)}`;
}

async function advancedIds(q: string): Promise<string[] | null> {
  const ids: string[] = [];
  let total = Number.POSITIVE_INFINITY;
  for (let page = 1; ids.length < total && page <= 200; page += 1) {
    const params = new URLSearchParams();
    params.set("q", q);
    params.append("fl[]", "identifier");
    params.set("rows", "100");
    params.set("page", String(page));
    params.set("output", "json");
    let response: Response;
    try {
      response = await fetch(`https://archive.org/advancedsearch.php?${params.toString()}`, {
        headers: { Accept: "application/json", "User-Agent": "DiariosYRevistas/1.0 (hemeroteca argentina)" },
        signal: AbortSignal.timeout(20000),
      });
    } catch {
      return ids.length ? ids : null;
    }
    if (!response.ok) return ids.length ? ids : null;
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
  return [...new Set(ids)];
}

const ID_DISK_TTL = 7 * 24 * 60 * 60 * 1000;

async function identifiersFor(query: string): Promise<string[] | null> {
  const saved = idCache.get(query);
  if (saved && Date.now() - saved.at < ID_TTL) return saved.ids;
  const onDisk = await diskGet<string[]>("ids", query, ID_DISK_TTL);
  if (onDisk?.length) {
    idCache.set(query, { at: Date.now(), ids: onDisk });
    return onDisk;
  }
  let ids: string[] | null = null;
  for (let attempt = 0; attempt < 2; attempt += 1) {
    ids = await advancedIds(query);
    if (ids) break;
    await wait(700 * (attempt + 1));
  }
  if (!ids) return null;
  idCache.set(query, { at: Date.now(), ids });
  if (ids.length) void diskSet("ids", query, ids);
  return ids;
}

function identifierQueries(clause: string, ids: string[]): string[] {
  const text = ftsTextClause(clause) || clause;
  const wrapped = text.includes(" ") ? `(${text})` : text;
  const queries: string[] = [];
  let bucket: string[] = [];
  let length = 0;
  const flush = () => {
    if (!bucket.length) return;
    const body = bucket.map((id) => `identifier:"${id.replace(/"/g, "")}"`).join(" OR ");
    queries.push(bucket.length === 1 ? `${wrapped} AND ${body}` : `${wrapped} AND (${body})`);
    bucket = [];
    length = 0;
  };
  for (const id of ids) {
    const piece = `identifier:"${id}"`.length + 4;
    if (bucket.length && length + piece > 1100) flush();
    bucket.push(id);
    length += piece;
  }
  flush();
  return queries;
}

function ftsTextClause(raw: string): string {
  const { phrases, words } = searchParts(raw);
  return [...phrases.map((phrase) => `"${phrase}"`), ...words].join(" AND ");
}

function ftsScope(names: string[]): string {
  const body = names.map((name) => `collection:${name}`).join(" OR ");
  return names.length === 1 ? body : `(${body})`;
}

function collectionQuery(clause: string, names: string[], year = ""): string {
  const parts = [ftsScope(names), ftsTextClause(clause) || clause];
  const yq = yearQuery(year).trim();
  if (yq) parts.push(yq);
  return parts.join(" AND ");
}

// Publications added from juan_maria's Archive.org uploads: title clauses that
// match their items in the full-text index.
const TITLE_SCOPES: Record<string, string> = {
  "drean-commodore": "(collection:drean-commodore-magazine OR title:\"Drean Commodore 02\" OR title:\"Drean Commodore 03\" OR title:\"Drean Commodore 06\" OR title:\"Drean Commodore 08\" OR title:\"Drean Commodore 09\" OR title:\"Drean Commodore 11\")",
  "mecanica-popular": 'title:"Mecanica Popular"',
  selecciones: 'title:"Selecciones"',
  "que-sucedio": 'title:"Que Sucedio"',
  "humor-registrado": '(title:"Humor N" OR title:"Humor Registrado")',
  dartagnan: "(identifier:dartagnann200novelas OR identifier:dartagnan321enero1974)",
  // Existing titles with extra identifiers outside their main collection
  intervalo: '(collection:intervalomagazine OR title:"Intervalo")',
  fierro: '(collection:fierromagazine OR title:"Fierro")',
  satiricon: '(collection:satiriconmagazine OR title:"Satiricon")',
  goles: 'title:"Goles"',
  billiken: 'title:"Billiken"',
  // Batch A non-pure-collection titles
  "el-porteno-diario": '(title:"El Porteño" AND collection:alanjas-newspaper-collections)',
  "el-monitor-educacion": '(title:"Monitor" AND title:"Educacion")',
  "revista-de-arquitectura": '(collection:pub_revista-de-arquitectura-1915 OR title:"Revista de Arquitectura")',
  "anales-sociedad-cientifica": '(collection:pub_anales-de-la-sociedad-cientifica-argentina OR title:"Anales de la Sociedad Científica Argentina")',
  "fallos-csjn": '(title:"Fallos de la Corte Suprema" OR title:"Fallos Corte Suprema")',
  "revista-tecnica": '(title:"Revista" AND title:"Tecnica")',
  "la-protesta": '(collection:anarquis-molatino AND title:"La Protesta")',
  "gazeta-ministerial": '(collection:jcbargentinagazeta AND title:"Gazeta Ministerial")',
  cabildo: 'title:"Cabildo"',
  "bandera-roja": '(collection:newsletter-bandera-roja OR title:"Bandera Roja")',
  // Batch B
  "la-discusion": "title:\"La Discusion\"",
  "expreso-imaginario": "(collection:expresoimaginario OR title:\"Expreso Imaginario\")",
  "esquiu": "collection:faithmagazines AND title:\"Esquiu\"",
  "clarin-suplementos-tecnologia": "(collection:lo-nuevo-en-tecnologia-ciencia-y-salud-user-uploads OR title:\"Lo nuevo en\" OR title:\"Ciencia y Tecnica\")",
  "club-nintendo-argentina": "collection:videogamemagazines AND title:\"Club Nintendo\"",
  "sociedad-entomologica": "collection:taxonomyarchive AND title:\"Entomologica\"",
  "mensajero-de-la-luna": "title:\"Mensajero de la Luna\"",
  "el-territorio": "title:\"El Territorio\"",
  "crono-digital": "title:\"Crono Digital\"",
  "playboy-argentina": "collection:mensmagazines_post70s AND title:\"Playboy Argentina\"",
  "corsa": "title:\"Corsa\"",
  "irrompibles": "title:\"Irrompibles\"",
  "replay": "title:\"Replay\"",
  "pc-juegos": "collection:videogamemagazines AND title:\"PC Juegos\"",
  "la-accion": "title:\"La Accion\"",
  "magic-kids": "title:\"Magic Kids\"",
  "somos": "title:\"Revista Somos\"",
  "jardin-zoologico": "title:\"Jardin Zoologico\"",
  "parabrisas": "title:\"Parabrisas\"",
  "todo-es-historia": "title:\"Todo es Historia\"",
  "aeroespacio": "title:\"Aeroespacio\"",
  "pelo": "title:\"Pelo\"",
  "autohistoria": "title:\"Autohistoria\"",
  "pronto": "title:\"Pronto\"",
  "belgranianos": "title:\"Belgranianos\"",
  "la-habitacion-popular": "title:\"Habitacion Popular\"",
  "pb-argentina": "title:\"PB Argentina\"",
  "hijitus": "title:\"Hijitus\"",
  // Batch C
  "patoruzito": "(title:\"Patoruzito\" OR title:\"Correrias de Patoruzito\")",
  "mundo-peronista": "title:\"Mundo Peronista\"",
  "sport": "title:\"Sport\"",
  "mundo-deportivo": "title:\"Mundo Deportivo\"",
  "loaded": "((collection:videogamemagazines AND title:\"Loaded\") OR title:\"Loaded #99\")",
  "revista-el-club": "title:\"Revista El Club\"",
  "cascabel": "title:\"Cascabel\"",
  "piluso": "title:\"Piluso\"",
  "estrategia": "title:\"Estrategia\"",
  "tv-guia": "title:\"TV Guia\"",
  "mistica": "title:\"Mistica\"",
  "radiofilm": "title:\"Radiofilm\"",
  "el-descamisado": "title:\"El Descamisado\"",
  "paparazzi": "title:\"Paparazzi\"",
  "caras": "title:\"Caras\"",
  "auto-club": "title:\"Auto Club\"",
  "coche-a-la-vista": "title:\"Coche a la Vista\"",
  "clarin-tapas": "title:\"Clarin Tapas\"",
  "micro-computacion": "title:\"Micro Computacion\"",
  "noticias": "title:\"Noticias\"",
  "anahi": "title:\"Anahi\"",
  "ases-y-motores": "title:\"Ases y Motores\"",
  "rugir-de-motores": "title:\"Rugir de Motores\"",
  "minguito": "title:\"Minguito\"",
  "militancia": "title:\"Militancia\"",
  "sudestada": "title:\"Sudestada\"",
  "el-centinela-1822": "collection:jcbargentina AND title:\"El Centinela\"",
  "idilio": "title:\"Idilio\"",
  "instituto-geografico-argentino": "title:\"Instituto Geografico Argentino\"",
  "ciencia-hoy": "title:\"Ciencia Hoy\"",
  "el-popular-olavarria": "title:\"El Popular\"",
  "siete-dias": "title:\"Siete Dias\"",
  "revista-de-buenos-aires": "title:\"Revista de Buenos Aires\"",
  "nueva-revista-buenos-aires": "title:\"Nueva Revista de Buenos Aires\"",
  "anteojito": "(title:\"Anteojito\" OR identifier:RevistaAnteojito* OR identifier:anteojito*)",
  "la-cancion-moderna": "(collection:LaCancionModerna OR title:\"La Cancion Moderna\")",
  "canciones-populares": "title:\"Canciones Populares\"",
  "automundo": "title:\"Automundo\"",
  "locuras-de-isidoro": "(title:\"Locuras de Isidoro\" OR title:\"Isidoro N\")",
  "lupin": "title:\"Lupin\"",
  "folklore": "title:\"Folklore\"",
  "tio-landru": "title:\"Tio Landru\"",
  "armas-y-tiro": "title:\"Armas y Tiro\"",
  "para-ti": "title:\"Para Ti\"",
  "primera-plana": "title:\"Primera Plana\"",
  "mengano": "title:\"Mengano\"",
  "k64": "title:\"K 64\"",
};

function ocrScopeQuery(slug: string, clause: string, year: string, scope: string): string {
  const text = ftsTextClause(clause) || clause;
  const wrapped = text.includes(" ") ? "(" + text + ")" : text;
  const yq = yearQuery(year).trim();
  return wrapped + " AND " + scope + (yq ? " AND " + yq : "");
}

async function queriesFor(slug: string, clause: string, year = ""): Promise<"down" | { allow: Set<string>; queries: string[] }> {
  const pub = getPublication(slug);
  if (!pub) return "down";
  const collections = collectionNames(pub.query);
  if (collections) return { allow: new Set(), queries: [collectionQuery(clause, collections, year)] };
  if (slug === "el-grafico") {
    const text = ftsTextClause(clause) || clause;
    const wrapped = text.includes(" ") ? `(${text})` : text;
    const scope = [
      "identifier:elgrafico*",
      "identifier:el-grafico*",
      "identifier:ElGrafico*",
      ...GRAFICO_IDS.map((id) => `identifier:"${id}"`),
    ].join(" OR ");
    const yq = yearQuery(year).trim();
    const query = `${wrapped} AND (${scope})${yq ? ` AND ${yq}` : ""}`;
    return { allow: new Set(), queries: [query] };
  }
  if (slug === "gente") {
    // Quoted identifier:"..." clauses return 0 hits in Archive.org's full-text
    // index for many items, so scope Gente by its titles instead and keep only
    // the identifiers that belong to the publication (drops the Italian "Gente").
    const listed = await identifiersFor(pub.query);
    const text = ftsTextClause(clause) || clause;
    const wrapped = text.includes(" ") ? `(${text})` : text;
    const yq = yearQuery(year).trim();
    const query = `${wrapped} AND (title:"Gente N" OR identifier:revista-gente-872)${yq ? ` AND ${yq}` : ""}`;
    return { allow: new Set(listed ?? []), queries: [query] };
  }
  const titleScope = TITLE_SCOPES[slug];
  if (titleScope) {
    // Like Gente: scope by title in the full-text index (robust for every item)
    // and keep only the identifiers that belong to the publication.
    const listed = await identifiersFor(pub.query);
    // New copies are usable as soon as Archive.org indexes their OCR, even if
    // the listing of the publication was cached before indexing finished.
    const ocrCopies: Record<string, string[]> = {"el-territorio":["el-territorio-1962-04-agosto-ocr"],"drean-commodore":["DreanCommodore02-ocr","DreanCommodore06-ocr","DreanCommodore08-ocr","DreanCommodore11-ocr","DreanCommodore03-ocr","DreanCommodore09-ocr"],"loaded":["loaded-99-argentine-video-game-magazine-ocr"]};
    if (ocrCopies[slug] && listed) {
      return {
        allow: new Set([...listed, ...ocrCopies[slug]]),
        queries: [ocrScopeQuery(slug, clause, year, titleScope)],
      };
    }
    const text = ftsTextClause(clause) || clause;
    const wrapped = text.includes(" ") ? "(" + text + ")" : text;
    const yq = yearQuery(year).trim();
    const query = wrapped + " AND " + titleScope + (yq ? " AND " + yq : "");
    return { allow: new Set(listed ?? []), queries: [query] };
  }
  const listed = await identifiersFor(pub.query);
  if (!listed || !listed.length) return "down";
  return { allow: new Set(listed), queries: identifierQueries(clause, listed) };
}

// Circuit breaker: when the be-api full-text index times out or returns a gateway
// error, skip it for a minute instead of making every search wait again.
const FTS_DOWN_MS = 10_000;
const FTS_DOWN_AFTER = 8;
let ftsDownUntil = 0;
let ftsFailures = 0;

function markFtsDown() {
  ftsFailures += 1;
  if (ftsFailures >= FTS_DOWN_AFTER) ftsDownUntil = Date.now() + FTS_DOWN_MS;
}

function markFtsUp() {
  ftsFailures = 0;
  ftsDownUntil = 0;
}

function ftsIsDown(): boolean {
  if (ftsDownUntil && Date.now() >= ftsDownUntil) {
    ftsFailures = 0;
    ftsDownUntil = 0;
    return false;
  }
  return Date.now() < ftsDownUntil;
}

async function ftsPage(
  q: string,
  from: number,
  size: number,
): Promise<{ total: number; hits: RawHit[] } | "rejected" | "down" | null> {
  const params = new URLSearchParams();
  params.set("q", q);
  params.set("size", String(size));
  params.set("from", String(from));
  if (ftsIsDown()) return "down";
  try {
    const response = await fetch(`${FTS}?${params.toString()}`, {
      headers: { Accept: "application/json", "User-Agent": "DiariosYRevistas/1.0 (hemeroteca argentina)" },
      signal: AbortSignal.timeout(TIMEOUT),
    });
    if (response.status === 404 || response.status === 422) return "rejected";
    if (response.status === 400) {
      const text = await response.text().catch(() => "");
      if (!/HTTP 50\d|backend encountered|timed? ?out|temporar/i.test(text)) return "rejected";
      markFtsDown();
      return "down";
    }
    if (response.status === 502 || response.status === 503 || response.status === 504) {
      markFtsDown();
      return "down";
    }
    if (!response.ok) return null;
    markFtsUp();
    const payload = (await response.json()) as { hits?: { total?: number; hits?: RawHit[] } };
    return { total: payload.hits?.total ?? 0, hits: payload.hits?.hits ?? [] };
  } catch {
    markFtsDown();
    return "down";
  }
}

async function untilPage(
  q: string,
  from: number,
  size: number,
): Promise<{ total: number; hits: RawHit[] } | "rejected" | null> {
  for (let attempt = 0; attempt < TRIES; attempt += 1) {
    const page = await ftsPage(q, from, size);
    if (page === "rejected") return page;
    // Gateway errors from be-api are often intermittent: retry a few times.
    if (page && page !== "down") return page;
    if (page === "down" && ftsIsDown()) return null;
    await wait(500 * (attempt + 1));
  }
  return null;
}

async function loadWindow(q: string, from: number, size: number): Promise<{ total: number; hits: RawHit[] } | "rejected"> {
  const page = await untilPage(q, from, size);
  if (page) return page;
  if (size <= 40 || ftsIsDown()) throw new Error("fts");
  const left = await untilPage(q, from, 40);
  const right = await untilPage(q, from + 40, size - 40);
  if (!left || !right || left === "rejected" || right === "rejected") {
    if (left === "rejected" || right === "rejected") return "rejected";
    throw new Error("fts");
  }
  return { total: left.total || right.total, hits: [...left.hits, ...right.hits] };
}

const MAX_FTS_ROWS = 400;

async function fetchQuery(q: string): Promise<{ total: number; hits: RawHit[] } | "rejected"> {
  const first = await loadWindow(q, 0, WINDOW);
  if (first === "rejected") return first;
  const limit = Math.min(first.total, MAX_FTS_ROWS);
  const offsets: number[] = [];
  for (let from = WINDOW; from < limit; from += WINDOW) offsets.push(from);
  const hits = [...first.hits];
  let cursor = 0;
  const workers = Array.from({ length: Math.min(CONCURRENCY, offsets.length) }, async () => {
    while (cursor < offsets.length) {
      const from = offsets[cursor];
      cursor += 1;
      const batch = await loadWindow(q, from, WINDOW);
      if (batch === "rejected") throw new Error("rejected");
      hits.push(...batch.hits);
    }
  });
  if (offsets.length) await Promise.all(workers);
  return { total: first.total, hits };
}

function rowsFrom(hits: RawHit[], allow: Set<string>, pubName: string, pubSlug: string, spanTo: number): FtsRow[] {
  const grouped = new Map<string, { identifier: string; stem: string; score: number; hit: RawHit }>();
  for (const hit of hits) {
    const fields = hit.fields;
    const identifier = textOf(fields?.identifier) || String(hit._id || "").split("|")[0];
    if (!identifier) continue;
    if (allow.size && !allow.has(identifier)) continue;
    const stem = pdfStem(textOf(fields?.file_basename)) || identifier;
    const key = `${identifier}/${stem}`;
    const score = typeof hit._score === "number" ? hit._score : 0;
    const current = grouped.get(key);
    if (current && current.score >= score) continue;
    grouped.set(key, { identifier, stem, score, hit });
  }
  const stems = new Map<string, number>();
  for (const row of grouped.values()) stems.set(row.identifier, (stems.get(row.identifier) || 0) + 1);
  const rows: FtsRow[] = [];
  for (const row of grouped.values()) {
    const bundled = stems.get(row.identifier)! > 1 || GRAFICO_IDS.includes(row.identifier) || looksBundled(row.stem);
    const dated = describe(row.identifier, row.stem, row.hit.fields, bundled, spanTo);
    const id = rowKey(row.identifier, row.stem, bundled);
    const issue: Issue = {
      id,
      title: dated.title,
      date: dated.date,
      collections: [],
      excerpt: excerptOf(row.hit.highlight?.text),
      page: bundled ? undefined : pageNumber(row.hit.fields?.page_num),
      pdf: bundled ? pdfFile(row.identifier, row.stem) : undefined,
      pubSlug,
      pubName,
    };
    rows.push({ id, score: row.score, stamp: stampOf(dated.date, dated.year), issue });
  }
  return rows;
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

function numberOf(row: FtsRow): number {
  const match = /Nº\s+(\d+)/.exec(row.issue.title);
  return match ? Number(match[1]) : 0;
}

function mergePack(rows: FtsRow[], extra: FtsRow[]): FtsRow[] {
  const byNumber = new Map<number, FtsRow>();
  const loose: FtsRow[] = [];
  for (const row of rows) {
    const number = numberOf(row);
    if (number) byNumber.set(number, row);
    else loose.push(row);
  }
  for (const row of extra) {
    const number = numberOf(row);
    const prev = number ? byNumber.get(number) : undefined;
    if (!prev) {
      if (number) byNumber.set(number, row);
      else loose.push(row);
      continue;
    }
    if (!/^\d{4}-\d{2}-\d{2}$/.test(prev.issue.date || "")) {
      byNumber.set(number, {
        ...row,
        score: Math.max(row.score, prev.score),
        issue: { ...row.issue, excerpt: row.issue.excerpt || prev.issue.excerpt },
      });
    }
  }
  return [...byNumber.values(), ...loose];
}

function rememberRows(key: string, rows: FtsRow[]) {
  noteCache.delete(key);
  noteCache.set(key, { at: Date.now(), rows });
  while (noteCache.size > 150) {
    const oldest = noteCache.keys().next().value;
    if (!oldest) break;
    noteCache.delete(oldest);
  }
}

async function loadRows(slug: string, clause: string, year = ""): Promise<FtsRow[]> {
  const key = `${slug}|${clause}|${year}`;
  const saved = noteCache.get(key);
  if (saved && Date.now() - saved.at < TTL) return saved.rows;
  const pending = inflight.get(key);
  if (pending) return pending;
  const job = (async () => {
    const fromDisk = await diskGet<FtsRow[]>("notes", key, DISK_TTL);
    if (fromDisk) {
      rememberRows(key, fromDisk);
      return fromDisk;
    }
    let rows: FtsRow[] = [];
    let failed = false;
    try {
      const planned = await queriesFor(slug, clause, year);
      if (planned === "down") throw new Error("down");
      const pub = getPublication(slug);
      const batches: ({ total: number; hits: RawHit[] } | "rejected" | null)[] = new Array(planned.queries.length).fill(null);
      let qCursor = 0;
      const qWorkers = Array.from({ length: Math.min(3, planned.queries.length) }, async () => {
        while (qCursor < planned.queries.length) {
          const idx = qCursor++;
          try {
            batches[idx] = await fetchQuery(planned.queries[idx]);
          } catch {
            batches[idx] = null;
          }
        }
      });
      await Promise.all(qWorkers);
      const okBatches = batches.filter((b): b is { total: number; hits: RawHit[] } => b !== null && b !== "rejected");
      if (!okBatches.length) throw new Error("down");
      const hits = okBatches.flatMap((batch) => batch.hits);
      rows = rowsFrom(hits, planned.allow, pub?.name || "", slug, pub?.to || 2100);
      if (slug === "gente" && !planned.allow.size) {
        rows = rows.filter((row) => !GENTE_EXCLUDED.has(row.issue.id));
      }
    } catch (error) {
      if (slug !== "el-grafico") throw error;
      failed = true;
    }
    if (slug === "el-grafico") {
      const { packRows } = await import("./grafico-pack.server");
      rows = mergePack(rows, await packRows(clause));
    }
    if (failed && !rows.length) throw new Error("down");
    rememberRows(key, rows);
    // Full-text failed and nothing local answered: don't persist an empty result.
    if (!failed || rows.length) void diskSet("notes", key, rows);
    return rows;
  })().finally(() => {
    if (inflight.get(key) === job) inflight.delete(key);
  });
  inflight.set(key, job);
  return job;
}

function issueNumberOf(issue: Issue): number {
  return issueNumber(`${issue.title} ${issue.id}`);
}

function bundledPdf(pdf?: string): { id: string; stem: string } | null {
  const match = /^https:\/\/archive\.org\/download\/([^/?#]+)\/([^?#]+)\.pdf$/i.exec(pdf || "");
  if (!match) return null;
  try {
    return { id: decodeURIComponent(match[1]), stem: decodeURIComponent(match[2]) };
  } catch {
    return null;
  }
}

function pickPrinted(text: string, year: number): string {
  const norm = text.toLowerCase().normalize("NFD").replace(/\p{M}/gu, "");
  const re =
    /(\d{1,2})\s+(?:de\s+)?(enero|febrero|marzo|abril|mayo|junio|julio|agosto|septiembre|setiembre|octubre|noviembre|diciembre)(?:\s+de)?\s+((?:17|18|19|20)\d{2})/g;
  const counts = new Map<string, number>();
  let match: RegExpExecArray | null;
  while ((match = re.exec(norm))) {
    const day = Number(match[1]);
    const month = MONTHS[match[2]] || 0;
    const found = Number(match[3]);
    if (!month || day < 1 || day > 31) continue;
    if (year && Math.abs(found - year) > 1) continue;
    const iso = validIso(found, month, day);
    if (!iso) continue;
    counts.set(iso, (counts.get(iso) || 0) + 1);
  }
  let best = "";
  let score = -1;
  for (const [iso, count] of counts) {
    const rank = count + (year && iso.startsWith(String(year)) ? 1000 : 0);
    if (rank > score) {
      score = rank;
      best = iso;
    }
  }
  return best;
}

const printedCache = new Map<string, string>();

async function printedDate(id: string, stem: string, year: number, timeoutMs = 2500): Promise<string> {
  const key = `${id}/${stem}`;
  const saved = printedCache.get(key);
  if (saved != null) return saved;
  try {
    const response = await fetch(
      `https://archive.org/download/${encodeURIComponent(id)}/${encodeURIComponent(stem)}_hocr_searchtext.txt.gz`,
      {
        headers: { "User-Agent": "DiariosYRevistas/1.0 (hemeroteca argentina)" },
        signal: AbortSignal.timeout(timeoutMs),
      },
    );
    if (!response.ok) return "";
    const text = gunzipSync(Buffer.from(await response.arrayBuffer())).toString("utf8");
    const iso = pickPrinted(text, year);
    printedCache.set(key, iso);
    return iso;
  } catch {
    return "";
  }
}

export async function withPrintedDates(items: Issue[]): Promise<Issue[]> {
  let cursor = 0;
  const out = items.slice();
  const deadline = Date.now() + 2500;
  const workers = Array.from({ length: Math.min(6, items.length) }, async () => {
    while (cursor < items.length) {
      const index = cursor;
      cursor += 1;
      if (Date.now() > deadline) continue;
      const issue = items[index];
      if (!issue?.date || !/^\d{4}$/.test(issue.date) || !issue.pdf) continue;
      const file = bundledPdf(issue.pdf);
      if (!file) continue;
      const remaining = deadline - Date.now();
      if (remaining < 300) continue;
      const iso = await printedDate(file.id, file.stem, Number(issue.date), remaining);
      if (iso) out[index] = { ...issue, date: iso };
    }
  });
  if (items.length) await Promise.all(workers);
  return out;
}

function orderRows(rows: FtsRow[], year: string, sort: string): FtsRow[] {
  const filtered = year ? rows.filter((row) => yearHit(row.issue.date, year)) : rows.slice();
  if (sort === "oldest" || sort === "newest") {
    const sign = sort === "oldest" ? 1 : -1;
    filtered.sort((a, b) => {
      if (!a.stamp && b.stamp) return 1;
      if (a.stamp && !b.stamp) return -1;
      if (a.stamp !== b.stamp) return a.stamp < b.stamp ? -sign : sign;
      const an = issueNumberOf(a.issue);
      const bn = issueNumberOf(b.issue);
      if (an !== bn) return an < bn ? -sign : sign;
      return b.score - a.score;
    });
    return filtered;
  }
  filtered.sort((a, b) => b.score - a.score || a.id.localeCompare(b.id));
  return filtered;
}

const LIVE = "https://archive.org/services/search/beta/page_production/";
const LIVE_TIMEOUT = 22000;
const LIVE_TRIES = 4;
const LIVE_TTL = 24 * 60 * 60 * 1000;
const LIVE_PAGE = 50;
const LIVE_SORT_MAX_TOTAL = 400;

type LiveHit = {
  _id?: string;
  fields?: {
    identifier?: string | string[];
    title?: string | string[];
    collection?: string[] | string;
    page_num?: number | number[];
    date?: string | string[];
  };
  highlight?: { text?: unknown };
  _score?: number;
};

type LivePageData = {
  total: number;
  items: Issue[];
};

const liveCache = new Map<string, { at: number; result: IssueResult }>();
const liveInflight = new Map<string, Promise<IssueResult | null>>();
const sortedItemsCache = new Map<string, { at: number; total: number; items: Issue[] }>();

function yearQuery(year: string): string {
  if (/^(?:17|18|19|20)\d{2}$/.test(year)) return ` year:${year}`;
  const range = /^\[((?:17|18|19|20)\d{2}) TO ((?:17|18|19|20)\d{2})\]$/.exec(year);
  if (!range) return "";
  return ` year:[${range[1]} TO ${range[2]}]`;
}

function liveIssue(hit: LiveHit, names: Set<string>, pubName: string, pubSlug: string): Issue | null {
  const fields = hit.fields;
  const identifier = textOf(fields?.identifier) || String(hit._id || "").split("|")[0];
  if (!identifier) return null;
  const collections = Array.isArray(fields?.collection)
    ? fields.collection.filter((item): item is string => typeof item === "string")
    : typeof fields?.collection === "string"
      ? [fields.collection]
      : [];
  if (names.size && collections.length && !collections.some((name) => names.has(name))) return null;
  const date = compactDate(identifier) || isoText(textOf(fields?.date)) || undefined;
  const rawPage = Array.isArray(fields?.page_num) ? fields.page_num[0] : fields?.page_num;
  const page = typeof rawPage === "number" && Number.isFinite(rawPage) ? Math.floor(rawPage) : undefined;
  return {
    id: identifier,
    title: textOf(fields?.title) || identifier,
    date,
    collections,
    excerpt: excerptOf(hit.highlight?.text),
    page,
    pubName,
    pubSlug,
  };
}

// Circuit breaker for the beta full-text backend (shared by all publications).
// Only several consecutive failures open it, and only for a short cooldown.
const LIVE_DOWN_MS = 10_000;
const LIVE_DOWN_AFTER = 8;
let liveDownUntil = 0;
let liveFailures = 0;

function noteLiveFailure() {
  liveFailures += 1;
  if (liveFailures >= LIVE_DOWN_AFTER) liveDownUntil = Date.now() + LIVE_DOWN_MS;
}

function noteLiveSuccess() {
  liveFailures = 0;
  liveDownUntil = 0;
}

/** Archive.org wraps transient backend 502s in an HTTP 400 response. */
async function transient400(response: Response): Promise<boolean> {
  try {
    const text = await response.text();
    return /HTTP 50\d|backend encountered|timed? ?out|temporar/i.test(text);
  } catch {
    return false;
  }
}

async function liveFetch(url: string): Promise<Response | null> {
  if (liveDownUntil && Date.now() >= liveDownUntil) {
    liveFailures = 0;
    liveDownUntil = 0;
  }
  if (Date.now() < liveDownUntil) return null;
  const headers = { Accept: "application/json", "User-Agent": "DiariosYRevistas/1.0 (hemeroteca argentina)" };
  for (let attempt = 0; attempt < LIVE_TRIES; attempt += 1) {
    if (attempt) await wait(500 * attempt + Math.floor(Math.random() * 300));
    try {
      const response = await fetch(url, { headers, signal: AbortSignal.timeout(LIVE_TIMEOUT) });
      if (response.ok) {
        noteLiveSuccess();
        return response;
      }
      const retryable =
        response.status === 429 ||
        response.status >= 500 ||
        (response.status === 400 && (await transient400(response)));
      if (!retryable) return null;
    } catch {
      // Timed out or network error: retry below.
    }
  }
  noteLiveFailure();
  return null;
}

/**
 * Fetch one page of FTS hits from Archive.org's page_production search endpoint
 * WITHOUT page_type=collection_details and WITH aggregations=false so Archive.org
 * skips its fragile collection_materialization and facet__* child requests.
 */
async function fetchLiveProductionPage(
  userQuery: string,
  pageNo: number,
  perPage: number,
  allowed: Set<string>,
  pubName: string,
  pubSlug: string,
): Promise<LivePageData | null> {
  const params = new URLSearchParams({
    user_query: userQuery,
    service_backend: "fts",
    hits_per_page: String(perPage),
    page: String(pageNo),
    aggregations: "false",
  });
  const response = await liveFetch(`${LIVE}?${params.toString()}`);
  if (!response) return null;
  let payload: { response?: { body?: { hits?: { total?: number; hits?: LiveHit[] } }; error?: unknown } };
  try {
    payload = (await response.json()) as typeof payload;
  } catch {
    return null;
  }
  const hits = payload.response?.body?.hits;
  if (!hits || typeof hits.total !== "number") return null;
  const seen = new Set<string>();
  const items: Issue[] = [];
  for (const hit of hits.hits ?? []) {
    const issue = liveIssue(hit, allowed, pubName, pubSlug);
    if (!issue || seen.has(issue.id)) continue;
    seen.add(issue.id);
    items.push(issue);
  }
  return { total: hits.total, items };
}

/**
 * Single-page fallback directly against be-api.us.archive.org/fts/v1/search
 * using the exact same Lucene query, so we never need to download all hits
 * when page_production has a transient hiccup.
 */
async function fetchBeApiSinglePage(
  userQuery: string,
  pageNo: number,
  perPage: number,
  allowed: Set<string>,
  pubName: string,
  pubSlug: string,
): Promise<LivePageData | null> {
  const from = (pageNo - 1) * perPage;
  const batch = await untilPage(userQuery, from, perPage);
  if (!batch || batch === "rejected") return null;
  const seen = new Set<string>();
  const items: Issue[] = [];
  for (const hit of batch.hits) {
    const issue = liveIssue(hit as LiveHit, allowed, pubName, pubSlug);
    if (!issue || seen.has(issue.id)) continue;
    seen.add(issue.id);
    items.push(issue);
  }
  return { total: batch.total, items };
}

async function fetchLivePage(
  userQuery: string,
  pageNo: number,
  perPage: number,
  allowed: Set<string>,
  pubName: string,
  pubSlug: string,
): Promise<LivePageData | null> {
  const primary = await fetchLiveProductionPage(userQuery, pageNo, perPage, allowed, pubName, pubSlug);
  if (primary) return primary;
  return fetchBeApiSinglePage(userQuery, pageNo, perPage, allowed, pubName, pubSlug);
}

function sortIssuesByDate(items: Issue[], sort: "oldest" | "newest"): Issue[] {
  const sign = sort === "oldest" ? 1 : -1;
  return items.slice().sort((a, b) => {
    const left = stampOf(a.date, yearIn(a.date || ""));
    const right = stampOf(b.date, yearIn(b.date || ""));
    if (!left && right) return 1;
    if (left && !right) return -1;
    if (left !== right) return left < right ? -sign : sign;
    const an = issueNumberOf(a);
    const bn = issueNumberOf(b);
    if (an !== bn) return an < bn ? -sign : sign;
    return a.id.localeCompare(b.id);
  });
}

function rememberLive(key: string, result: IssueResult) {
  liveCache.delete(key);
  liveCache.set(key, { at: Date.now(), result });
  while (liveCache.size > 150) {
    const oldest = liveCache.keys().next().value;
    if (!oldest) break;
    liveCache.delete(oldest);
  }
}

function rememberSortedItems(key: string, total: number, items: Issue[]) {
  sortedItemsCache.delete(key);
  sortedItemsCache.set(key, { at: Date.now(), total, items });
  while (sortedItemsCache.size > 60) {
    const oldest = sortedItemsCache.keys().next().value;
    if (!oldest) break;
    sortedItemsCache.delete(oldest);
  }
}

async function liveNotes(
  slug: string,
  clause: string,
  year: string,
  page: number,
  sort: string,
): Promise<IssueResult | null> {
  const pub = getPublication(slug);
  if (slug === "drean-commodore") return null; // Search also the OCR copies outside the original collection.
  const names = collectionNames(pub?.query || "") || (pub?.collections.length ? pub.collections : null);
  if (!pub || !names?.length) return null;
  const safePage = Math.min(200, Math.max(1, Math.floor(page || 1)));
  const userQuery = collectionQuery(clause, names, year);
  const key = `${slug}|${userQuery}|${sort}|${safePage}`;
  const saved = liveCache.get(key);
  if (saved && Date.now() - saved.at < LIVE_TTL) return saved.result;
  const pending = liveInflight.get(key);
  if (pending) return pending;
  const job = (async (): Promise<IssueResult | null> => {
    const fromDisk = await diskGet<IssueResult>("live", key, LIVE_TTL);
    if (fromDisk?.ok) {
      rememberLive(key, fromDisk);
      return fromDisk;
    }
    const allowed = new Set(names);

    // Date-sorted searches: Archive.org's FTS backend does not support sort=date:asc/desc,
    // so for manageable result sets (<= LIVE_SORT_MAX_TOTAL) we collect all pages and sort
    // chronologically across the full result set, then slice the requested page.
    if (sort === "oldest" || sort === "newest") {
      const poolKey = `${slug}|${userQuery}`;
      let pool = sortedItemsCache.get(poolKey);
      if (pool && Date.now() - pool.at >= LIVE_TTL) pool = undefined;
      if (!pool) {
        const first = await fetchLivePage(userQuery, 1, LIVE_PAGE, allowed, pub.name, slug);
        if (!first) return null;
        if (first.total <= LIVE_PAGE) {
          pool = { at: Date.now(), total: first.total, items: first.items };
          rememberSortedItems(poolKey, pool.total, pool.items);
        } else if (first.total <= LIVE_SORT_MAX_TOTAL) {
          const totalPages = Math.ceil(first.total / LIVE_PAGE);
          const extraPages = Array.from({ length: totalPages - 1 }, (_, i) => i + 2);
          const seen = new Set(first.items.map((item) => item.id));
          const allItems = first.items.slice();
          let cursor = 0;
          const workers = Array.from({ length: Math.min(3, extraPages.length) }, async () => {
            while (cursor < extraPages.length) {
              const p = extraPages[cursor];
              cursor += 1;
              const batch = await fetchLivePage(userQuery, p, LIVE_PAGE, allowed, pub.name, slug);
              if (!batch) continue;
              for (const item of batch.items) {
                if (seen.has(item.id)) continue;
                seen.add(item.id);
                allItems.push(item);
              }
            }
          });
          await Promise.all(workers);
          pool = { at: Date.now(), total: Math.max(first.total, allItems.length), items: allItems };
          rememberSortedItems(poolKey, pool.total, pool.items);
        } else {
          // Very large result set: fetch requested page and sort that page by date.
          const target = safePage === 1 ? first : await fetchLivePage(userQuery, safePage, LIVE_PAGE, allowed, pub.name, slug);
          if (!target) return null;
          const result: IssueResult = {
            ok: true,
            total: target.total,
            page: safePage,
            pages: Math.max(1, Math.ceil(target.total / LIVE_PAGE)),
            items: sortIssuesByDate(target.items, sort),
          };
          rememberLive(key, result);
          void diskSet("live", key, result);
          return result;
        }
      }
      const ordered = sortIssuesByDate(pool.items, sort);
      const total = ordered.length;
      const pages = Math.max(1, Math.ceil(total / LIVE_PAGE));
      const clampedPage = Math.min(safePage, pages);
      const start = (clampedPage - 1) * LIVE_PAGE;
      const result: IssueResult = {
        ok: true,
        total,
        page: clampedPage,
        pages,
        items: ordered.slice(start, start + LIVE_PAGE),
      };
      rememberLive(key, result);
      void diskSet("live", key, result);
      return result;
    }

    // Relevance order (default): fetch only the requested page.
    const pageData = await fetchLivePage(userQuery, safePage, LIVE_PAGE, allowed, pub.name, slug);
    if (!pageData) return null;
    const result: IssueResult = {
      ok: true,
      total: pageData.total,
      page: safePage,
      pages: Math.max(1, Math.ceil(pageData.total / LIVE_PAGE)),
      items: pageData.items,
    };
    rememberLive(key, result);
    void diskSet("live", key, result);
    return result;
  })().finally(() => {
    if (liveInflight.get(key) === job) liveInflight.delete(key);
  });
  liveInflight.set(key, job);
  return job;
}

/** Link to the same search on Archive.org, keeping the user's query and year filter. */
function archiveFallbackLink(pub: NonNullable<ReturnType<typeof getPublication>>, q: string, year = ""): string {
  const original = q.trim();
  const names = collectionNames(pub.query || "") || (pub.collections.length ? pub.collections : null);
  const yearParam = /^(?:17|18|19|20)\d{2}$/.test(year)
    ? `&and%5B%5D=${encodeURIComponent(`year:"${year}"`)}`
    : "";
  if (names?.length) {
    return `https://archive.org/details/${encodeURIComponent(names[0])}?tab=collection&query=${encodeURIComponent(original)}&sin=TXT${yearParam}`;
  }
  return `https://archive.org/search?query=${encodeURIComponent(`${original} ${pub.name}`)}${yearParam}`;
}

const CATALOG_PAGE = 48;
const CATALOG_TTL = 10 * 60 * 1000;
const DISK_TTL = 24 * 60 * 60 * 1000;
const catalogCache = new Map<string, { at: number; result: IssueResult }>();
const catalogInflight = new Map<string, Promise<IssueResult | null>>();

function scopeClause(pub: NonNullable<ReturnType<typeof getPublication>>): string {
  if (pub.slug === "drean-commodore") return "(" + pub.query + ")";
  const names = collectionNames(pub.query || "");
  if (names?.length) {
    const body = names.map((name) => `collection:${name}`).join(" OR ");
    return names.length === 1 ? body : `(${body})`;
  }
  if (pub.collections.length) {
    const body = pub.collections.map((name) => `collection:${name}`).join(" OR ");
    return pub.collections.length === 1 ? body : `(${body})`;
  }
  const query = (pub.query || "").trim();
  return query ? `(${query})` : "";
}

/**
 * Fallback when Archive.org's full-text index is down: search the catalog
 * (title / description metadata) with advancedsearch.php, scoped to this
 * publication. Fast (<1-2 s) and never throws.
 */
async function catalogFallback(
  slug: string,
  clause: string,
  q: string,
  year: string,
  page: number,
  sort: string,
): Promise<IssueResult | null> {
  const pub = getPublication(slug);
  if (!pub) return null;
  const scope = scopeClause(pub);
  if (!scope) return null;
  const safePage = Math.min(200, Math.max(1, Math.floor(page || 1)));
  const key = `${slug}|${clause}|${year}|${sort}|${safePage}`;
  const saved = catalogCache.get(key);
  if (saved && Date.now() - saved.at < CATALOG_TTL) return saved.result;
  const pending = catalogInflight.get(key);
  if (pending) return pending;
  const job = (async (): Promise<IssueResult | null> => {
    const text = ftsTextClause(clause) || clause;
    const wrapped = text.includes(" ") ? `(${text})` : text;
    let query = `${wrapped} AND ${scope}`;
    const yq = yearQuery(year).trim();
    if (yq) query += ` AND ${yq}`;
    const params = new URLSearchParams();
    params.set("q", query);
    for (const field of ["identifier", "title", "date", "collection"]) params.append("fl[]", field);
    params.set("rows", String(CATALOG_PAGE));
    params.set("page", String(safePage));
    if (sort === "oldest") params.append("sort[]", "date asc");
    else if (sort === "newest") params.append("sort[]", "date desc");
    params.set("output", "json");
    let docs: { identifier?: string; title?: string; date?: string; collection?: string[] | string }[] = [];
    let total = 0;
    try {
      const response = await fetch(`https://archive.org/advancedsearch.php?${params.toString()}`, {
        headers: { Accept: "application/json", "User-Agent": "DiariosYRevistas/1.0 (hemeroteca argentina)" },
        signal: AbortSignal.timeout(8000),
      });
      if (!response.ok) return null;
      const payload = (await response.json()) as {
        response?: { numFound?: number; docs?: typeof docs };
      };
      docs = payload.response?.docs ?? [];
      total = payload.response?.numFound ?? docs.length;
    } catch {
      return null;
    }
    const items: Issue[] = [];
    const seen = new Set<string>();
    for (const doc of docs) {
      const identifier = textOf(doc.identifier);
      if (!identifier || seen.has(identifier)) continue;
      seen.add(identifier);
      const collections = Array.isArray(doc.collection)
        ? doc.collection
        : typeof doc.collection === "string"
          ? [doc.collection]
          : [];
      items.push({
        id: identifier,
        title: textOf(doc.title) || identifier,
        date: compactDate(identifier) || isoText(textOf(doc.date)) || undefined,
        collections,
        pubName: pub.name,
        pubSlug: slug,
      });
    }
    const archiveLink = archiveFallbackLink(pub, q, year);
    const result: IssueResult = {
      ok: true,
      total,
      page: safePage,
      pages: Math.max(1, Math.ceil(total / CATALOG_PAGE)),
      items,
      notice:
        "El índice de texto completo de Archive.org no está disponible por ahora. " +
        "Mostramos coincidencias por título y ficha del catálogo de esta publicación. " +
        `También podés buscar directo en Archive.org: ${archiveLink}`,
    };
    catalogCache.delete(key);
    catalogCache.set(key, { at: Date.now(), result });
    while (catalogCache.size > 150) {
      const oldest = catalogCache.keys().next().value;
      if (!oldest) break;
      catalogCache.delete(oldest);
    }
    return result;
  })().finally(() => {
    if (catalogInflight.get(key) === job) catalogInflight.delete(key);
  });
  catalogInflight.set(key, job);
  return job;
}

export async function searchFichaNotes(input: {
  slug: string;
  q: string;
  year: string;
  page: number;
  sort: string;
}): Promise<IssueResult> {
  const clause = noteClause(input.q);
  if (!clause) return { ok: false, message: "Escribí una palabra de al menos dos letras." };
  if (!getPublication(input.slug)) return { ok: false, message: "Esa publicación no está en el mostrador." };
  if (input.slug === "pelo") {
    const { peloNotes } = await import("./pelo.server");
    return peloNotes({ q: input.q, year: input.year, page: input.page, sort: input.sort });
  }
  const live = await liveNotes(input.slug, clause, input.year, input.page, input.sort);
  if (live) return live;
  try {
    const rows = await loadRows(input.slug, clause, input.year);
    const ordered = orderRows(rows, input.year, input.sort);
    const slice = slicePage(ordered, input.page, SORTED_PAGE);
    let items = await withPrintedDates(slice.items.map((row) => row.issue));
    if (input.slug === "el-grafico") {
      const { fillPackExcerpts } = await import("./grafico-pack.server");
      items = await fillPackExcerpts(items, clause);
    }
    return {
      ok: true,
      total: ordered.length,
      page: slice.page,
      pages: slice.pages,
      items,
    };
  } catch {
    const fallback = await catalogFallback(input.slug, clause, input.q, input.year, input.page, input.sort);
    if (fallback) return fallback;
    return { ok: false, message: "El índice de texto no respondió. Probá de nuevo en un momento." };
  }
}
