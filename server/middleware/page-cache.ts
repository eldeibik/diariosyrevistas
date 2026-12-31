/**
 * In-memory HTML response cache for the Node server (Oracle VM).
 *
 * The SSR of the home page renders ~270 covers and weighs ~750 KB, so every
 * visit paid the full render. On the node-server preset there is no CDN in
 * front of Node, so repeat visits of public pages are answered from memory.
 *
 * - Only active when process.env.VERCEL is not set (Vercel keeps its own CDN).
 * - Allowlist: /, /p/*, /ahira*, /americalee*, /iai*, /mapa, /buscar (GET only).
 *   Never cached: /guardados, /api/*, /_serverFn/*, static assets.
 * - Only status 200 text/html, no Set-Cookie, no Content-Encoding.
 * - Pages that say Archive.org did not answer ("No respondió") or that its
 *   full-text index was unavailable ("no está disponible por ahora") are not
 *   cached, so a retry really retries.
 * - 5 min TTL, at most 100 entries and ~40 MB, oldest evicted first.
 * - Concurrent requests for the same uncached URL share one render.
 * - Adds "X-Page-Cache: HIT | MISS | COALESCED".
 */

interface CacheEvent {
  url: URL;
  req: { method: string; headers?: Headers };
}

const TTL_MS = 5 * 60 * 1000;
const DEGRADED = ["No respondió", "no está disponible por ahora", "El índice de texto no respondió"];
const MAX_ENTRIES = 100;
const MAX_BYTES = 40 * 1024 * 1024;

type Entry = {
  body: Uint8Array;
  headers: [string, string][];
  statusText: string;
  expires: number;
  bytes: number;
};

let currentPeloVersion = "";
let currentPanoramaVersion = "";

const cache = new Map<string, Entry>();
const inflight = new Map<string, Promise<Entry | null>>();
let totalBytes = 0;

function enabled(): boolean {
  return typeof process !== "undefined" && !process.env.VERCEL;
}

function normalizePath(pathname: string): string {
  if (pathname.length > 1 && pathname.endsWith("/")) return pathname.replace(/\/+$/, "") || "/";
  return pathname;
}

function cacheablePath(pathname: string): boolean {
  const path = normalizePath(pathname);
  if (path.startsWith("/api/") || path.startsWith("/_serverFn/") || path.startsWith("/guardados")) return false;
  if (/\.[a-z0-9]+$/i.test(path)) return false;
  if (path === "/" || path === "/mapa" || path === "/buscar") return true;
  if (path === "/ahira" || path.startsWith("/ahira/")) return true;
  if (path === "/americalee" || path.startsWith("/americalee/")) return true;
  if (path === "/iai" || path.startsWith("/iai/")) return true;
  if (/^\/p\/[^/]+$/.test(path)) return true;
  return false;
}

function cacheKey(event: CacheEvent): string {
  const h = event.req?.headers;
  const host = (h?.get("x-forwarded-host") ?? h?.get("host") ?? event.url.host ?? "")
    .split(",")[0]
    .trim()
    .toLowerCase();
  let key = host + "|" + event.url.pathname + event.url.search;
  const path = normalizePath(event.url.pathname);
  if (path === "/p/pelo" || path === "/buscar") key += "|pelo:" + currentPeloVersion;
  if (path === "/ahira/panorama" || path === "/buscar" || path === "/") key += "|panorama:" + currentPanoramaVersion;
  return key;
}

function get(key: string): Entry | undefined {
  const entry = cache.get(key);
  if (!entry) return undefined;
  if (entry.expires <= Date.now()) {
    cache.delete(key);
    totalBytes -= entry.bytes;
    return undefined;
  }
  return entry;
}

function set(key: string, entry: Entry): void {
  const previous = cache.get(key);
  if (previous) {
    cache.delete(key);
    totalBytes -= previous.bytes;
  }
  cache.set(key, entry);
  totalBytes += entry.bytes;
  const now = Date.now();
  for (const [k, e] of cache) {
    if (e.expires <= now) {
      cache.delete(k);
      totalBytes -= e.bytes;
    }
  }
  while (cache.size > 0 && (cache.size > MAX_ENTRIES || totalBytes > MAX_BYTES)) {
    const oldest = cache.keys().next().value as string;
    const e = cache.get(oldest)!;
    cache.delete(oldest);
    totalBytes -= e.bytes;
  }
}

function respond(entry: Entry, state: "HIT" | "COALESCED"): Response {
  const headers = new Headers(entry.headers);
  headers.set("x-page-cache", state);
  return new Response(entry.body.slice(), { status: 200, statusText: entry.statusText, headers });
}

function storable(response: Response): boolean {
  if (response.status !== 200) return false;
  if (response.headers.has("set-cookie")) return false;
  const type = response.headers.get("content-type") ?? "";
  if (!type.toLowerCase().includes("text/html")) return false;
  const encoding = response.headers.get("content-encoding");
  if (encoding && encoding.toLowerCase() !== "identity") return false;
  return true;
}

async function render(key: string, next: () => unknown | Promise<unknown>): Promise<unknown> {
  const pending = inflight.get(key);
  if (pending) {
    const shared = await pending.catch(() => null);
    if (shared && shared.expires > Date.now()) return respond(shared, "COALESCED");
    return await next();
  }

  let settle!: (entry: Entry | null) => void;
  const slot = new Promise<Entry | null>((resolve) => {
    settle = resolve;
  });
  inflight.set(key, slot);
  try {
    const result = await next();
    if (!(result instanceof Response) || !storable(result)) {
      settle(null);
      return result;
    }
    const body = new Uint8Array(await result.arrayBuffer());
    const headers = new Headers(result.headers);
    headers.set("content-length", String(body.byteLength));
    const html = new TextDecoder().decode(body);
    // Degraded pages (Archive.org did not answer, or its full-text index was
    // unavailable and we fell back to the catalog) are never cached, so the
    // next request retries Archive.org live.
    const failed = DEGRADED.some((marker) => html.includes(marker));
    const entry: Entry = {
      body,
      headers: [...headers.entries()],
      statusText: result.statusText,
      expires: Date.now() + TTL_MS,
      bytes: body.byteLength + 1024,
    };
    if (!failed && entry.bytes <= MAX_BYTES) set(key, entry);
    settle(failed ? null : entry);
    headers.set("x-page-cache", "MISS");
    return new Response(body, { status: 200, statusText: result.statusText, headers });
  } catch (error) {
    settle(null);
    throw error;
  } finally {
    inflight.delete(key);
  }
}

export default async function pageCache(
  event: CacheEvent,
  next: () => unknown | Promise<unknown>,
): Promise<unknown> {
  const method = (event.req?.method ?? "GET").toUpperCase();
  if (!enabled() || method !== "GET" || !cacheablePath(event.url.pathname)) return next();
  const path = normalizePath(event.url.pathname);
  if (path === "/p/pelo" || path === "/buscar") {
    const { peloDataVersion } = await import("../../src/lib/pelo.server");
    currentPeloVersion = peloDataVersion();
  }
  if (path === "/ahira/panorama" || path === "/buscar" || path === "/") {
    const { panoramaVersion } = await import("../../src/lib/ahira-panorama.server");
    currentPanoramaVersion = panoramaVersion();
  }
  const key = cacheKey(event);
  const hit = get(key);
  if (hit) return respond(hit, "HIT");
  return render(key, next);
}
