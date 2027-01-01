import { existsSync, readFileSync, readdirSync, statSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { ahiraMags, getAhiraMag } from "@/data/ahira";
import { PAGE_SIZE, cleanSpan, compareByOrder, searchParts, yearHit, yearSpan, type Issue, type IssueResult, type PubFacet, type ResultOrder } from "@/lib/archive";
import { SORTED_PAGE, slicePage } from "@/lib/sorted-fts";
import { hasAhiraIndex, indexedAhiraMatches, readIndexedAhira } from "@/lib/ahira-index.server";
import { panoramaMatches, panoramaVersion, readPanorama } from "@/lib/ahira-panorama.server";

type Row = {
  t?: string;
  d?: string;
  y?: string | number;
  m?: string | number;
  pdf?: string;
  img?: string;
  url?: string;
  s?: string;
};

type Store = Record<string, Row[]>;

type Query = {
  slug?: string;
  q?: string;
  year?: string;
  page?: number;
  sort?: ResultOrder;
};

const GROUPS: Record<string, string> = {
  a: "aáàäâ",
  e: "eéèëê",
  i: "iíìïî",
  o: "oóòöô",
  u: "uúùüû",
  n: "nñ",
};

let diskCache: { mtime: number; size: number; data: Store } | null = null;

function fold(value: string): string {
  return value
    .normalize("NFD")
    .replace(/\p{M}/gu, "")
    .toLowerCase();
}

function pattern(word: string): string {
  return [...word]
    .map((char) => {
      const base = fold(char);
      const group = GROUPS[base];
      if (group) return `[${group}${group.toUpperCase()}]`;
      return char.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
    })
    .join("");
}

function termsOf(raw: string): string[] | null {
  const { phrases, words } = searchParts(raw);
  const terms = [...phrases, ...words];
  return terms.length ? terms : null;
}

function clip(text: string, terms: string[]): string {
  const flat = text.replace(/\s+/g, " ").trim();
  if (!flat) return "";
  const re = new RegExp(terms.map(pattern).join("|"), "i");
  const at = re.exec(flat)?.index ?? 0;
  const start = Math.max(0, at - 70);
  let slice = flat.slice(start, start + 280);
  if (start > 0) slice = `…${slice}`;
  if (start + 280 < flat.length) slice = `${slice}…`;
  return slice.replace(new RegExp(terms.map(pattern).join("|"), "gi"), "{{{$&}}}");
}

function panoramaClip(text: string, terms: string[]): string {
  if (!text.trim()) return "";
  const patterns = terms.map((term) => term.trim().split(/\s+/).map(pattern).join("\\s+"));
  const match = new RegExp(patterns.join("|"), "i").exec(text);
  const at = match?.index ?? 0;
  const before = text.slice(Math.max(0, at - 1000), at).replace(/\s+/g, " ").trimStart();
  const after = text.slice(at, at + 4000).replace(/\s+/g, " ");
  const prefix = before.slice(-70);
  let slice = (prefix + after).slice(0, 280);
  if (at > 1000 || before.length > 70) slice = "…" + slice;
  if (at + 4000 < text.length || prefix.length + after.length > 280) slice += "…";
  return slice.replace(new RegExp(terms.map(pattern).join("|"), "gi"), (found) => "{{{" + found + "}}}");
}

function readDisk(): Store | null {
  const path = join(process.cwd(), "src/data/ahira-issues.json");
  try {
    const stat = statSync(path);
    if (diskCache && diskCache.mtime === stat.mtimeMs && diskCache.size === stat.size) {
      return diskCache.data;
    }
    const data = JSON.parse(readFileSync(path, "utf8")) as Store;
    if (!data || typeof data !== "object" || Array.isArray(data)) return diskCache?.data ?? null;
    diskCache = { mtime: stat.mtimeMs, size: stat.size, data };
    return data;
  } catch {
    return diskCache?.data ?? null;
  }
}

async function loadStore(): Promise<Store> {
  if (process.env.NODE_ENV !== "production") {
    const disk = readDisk();
    if (disk) return disk;
  }
  try {
    const mod = (await import("../data/ahira-issues.json")) as unknown as { default?: Store };
    const data = mod.default ?? (mod as unknown as Store);
    if (data && typeof data === "object" && !Array.isArray(data)) return data;
  } catch {
    const disk = readDisk();
    if (disk) return disk;
  }
  return {};
}

const textCache = new Map<string, Map<number, string>>();

function textRoot(): string {
  const beside = join(fileURLToPath(new URL(".", import.meta.url)), "../data/ahira-text");
  if (existsSync(beside)) return beside;
  return join(process.cwd(), "src/data/ahira-text");
}

function readDiskTexts(slug: string): Map<number, string> {
  const found = new Map<number, string>();
  const dir = join(textRoot(), slug);
  if (!existsSync(dir)) return found;
  for (const name of readdirSync(dir)) {
    const match = /^(\d+)\.txt$/.exec(name);
    if (!match) continue;
    try {
      const text = readFileSync(join(dir, name), "utf8");
      if (text.trim()) found.set(Number(match[1]), text);
    } catch {
      // A missing file just means that issue is searched by its sumario.
    }
  }
  return found;
}

function issueIndex(key: string, slug: string): number | null {
  const match = new RegExp(`(?:^|[/:])${slug}[/:](\\d+)\\.txt$`).exec(key);
  return match ? Number(match[1]) : null;
}

async function readBundledTexts(slug: string): Promise<Map<number, string>> {
  const found = new Map<number, string>();
  if (process.env.NODE_ENV !== "production") return found;
  try {
    const { useStorage } = await import("nitro/storage");
    for (const base of ["", "/assets", "/assets/ahira-text", "assets:ahira-text"]) {
      const storage = useStorage(base);
      const keys = await storage.getKeys();
      const mine = keys.filter((key) => issueIndex(key, slug) != null);
      for (const key of mine) {
        const index = issueIndex(key, slug);
        if (index == null || found.has(index)) continue;
        const text = await storage.getItem<string>(key);
        if (typeof text === "string" && text.trim()) found.set(index, text);
      }
      if (found.size > 0) return found;
    }
  } catch (error) {
    console.error("[ahira] no se pudieron leer los PDF empaquetados", error);
  }
  return found;
}

async function magazineText(slug: string): Promise<Map<number, string>> {
  const cached = textCache.get(slug);
  if (cached && cached.size > 0) return cached;
  const bundled = await readBundledTexts(slug);
  const found = bundled.size > 0 ? bundled : readDiskTexts(slug);
  if (found.size > 0) textCache.set(slug, found);
  return found;
}

function yearText(row: Row): string {
  const year = String(row.y ?? "");
  return /^(18|19|20)\d{2}$/.test(year) ? year : "";
}

function monthNumber(row: Row): number {
  const month = Number(row.m);
  return month >= 1 && month <= 12 ? month : 0;
}

function dateOf(row: Row): string | undefined {
  const year = yearText(row);
  if (!year) return undefined;
  const month = monthNumber(row);
  if (month) return `${year}-${String(month).padStart(2, "0")}`;
  return year;
}

export async function collectAhira(query: { q?: string; year?: string; slug?: string; deadline?: number }): Promise<{
  issues: Issue[];
  facets: PubFacet[];
  notice?: string;
}> {
  const year = cleanSpan(query.year);
  const terms = termsOf(query.q || "");
  const only = query.slug?.trim() || "";
  const store = await loadStore();
  const mags = only ? ahiraMags.filter((mag) => mag.slug === only) : ahiraMags;
  const loaded = ahiraMags.filter((mag) => (store[mag.slug]?.length ?? 0) > 0).length;
  const notice =
    !only && loaded < ahiraMags.length
      ? `El índice de Ahira va por ${loaded} de ${ahiraMags.length} revistas. Las que faltan se están sumando.`
      : undefined;

  const issues: Issue[] = [];
  const facets: PubFacet[] = [];
  const needsIndex = terms && mags.some((mag) => hasAhiraIndex(mag.slug));
  const indexed = needsIndex && terms ? await indexedAhiraMatches(terms, only) : null;
  const indexedFallback = async (slug: string): Promise<Map<number, string>> => {
    const found = new Map<number, string>();
    for (let i = 0; i < (store[slug]?.length ?? 0); i++) {
      const text = readIndexedAhira(slug, i);
      if (text) found.set(i, text);
    }
    return found;
  };
  for (const mag of mags) {
    if (query.deadline && Date.now() > query.deadline) break;
    await new Promise((resolve) => setTimeout(resolve, 0));
    const rows = store[mag.slug] ?? [];
    let count = 0;
    const external = mag.slug === "panorama" && Boolean(panoramaVersion());
    const externalMatches = external && terms ? await panoramaMatches(terms) : null;
    const diskIndexed = Boolean(terms && hasAhiraIndex(mag.slug));
    const indexedMatches = diskIndexed && indexed ? indexed.get(mag.slug) : undefined;
    const texts = terms && !external && !indexedMatches
      ? (diskIndexed ? await indexedFallback(mag.slug) : await magazineText(mag.slug))
      : new Map<number, string>();
    rows.forEach((row, index) => {
      if (!yearHit(yearText(row), year)) return;
      const title = (row.t || mag.name).trim();
      const sumario = row.s || "";
      let body = texts.get(index) || "";
      if (terms && externalMatches) {
        const meta = fold(title + "\n" + (row.d || "") + "\n" + sumario).replace(/\s+/g, " ");
        const matched = terms.every((term, k) => meta.includes(fold(term).replace(/\s+/g, " ")) || externalMatches[k].has(index));
        if (!matched) return;
        body = readPanorama(index);
      } else if (terms && indexedMatches) {
        if (!yearHit(yearText(row), year)) return;
        if (!indexedMatches.has(index)) return;
        body = readIndexedAhira(mag.slug, index);
      } else if (terms) {
        const hay = fold(`${title}\n${row.d || ""}\n${sumario}\n${body}`).replace(/\s+/g, " ");
        if (!terms.every((term) => hay.includes(fold(term).replace(/\s+/g, " ")))) return;
      }
      const excerptText = (body || sumario || `${row.d || ""} ${title}`);
      const excerpt = terms ? (external || diskIndexed ? panoramaClip(excerptText, terms) : clip(excerptText, terms)) : undefined;
      count += 1;
      issues.push({
        id: `ahira:${mag.slug}:${index}`,
        title,
        date: dateOf(row),
        collections: [],
        excerpt: excerpt || undefined,
        image: row.img || mag.cover || undefined,
        pdf: row.pdf || undefined,
        href: row.url || undefined,
        pubName: mag.name,
        pubSlug: `ahira:${mag.slug}`,
      });
    });
    if (count) facets.push({ id: `ahira:${mag.slug}`, name: mag.name, count });
  }
  return { issues, facets, notice };
}

export async function searchAhiraIssues(query: Query): Promise<IssueResult> {
  const slug = query.slug?.trim() || "";
  if (slug && !getAhiraMag(slug)) {
    return { ok: false, message: "Esa revista no está en el mostrador." };
  }
  const page = Math.min(200, Math.max(1, Math.floor(query.page || 1)));
  const collected = await collectAhira({ ...query, slug });
  const order: Exclude<ResultOrder, ""> =
    query.sort === "oldest" || query.sort === "type" || query.sort === "newest" ? query.sort : "oldest";
  const mine = (slug ? collected.issues.filter((issue) => issue.pubSlug === `ahira:${slug}`) : collected.issues).slice();
  mine.sort(compareByOrder(order));
  const start = (page - 1) * PAGE_SIZE;
  return {
    ok: true,
    total: mine.length,
    page,
    pages: Math.max(1, Math.ceil(mine.length / PAGE_SIZE)),
    items: mine.slice(start, start + PAGE_SIZE),
    notice: collected.notice,
  };
}

const DAY = 24 * 60 * 60 * 1000;
type AhiraSaved = { at: number; issues: Issue[]; facets: PubFacet[]; aside?: string };
const ahiraCache = new Map<string, AhiraSaved>();

function presentAhira(saved: AhiraSaved, sort: string | undefined, page: number, stale: boolean): import("@/lib/source-search").SourceOk {
  const order: Exclude<ResultOrder, ""> | "" =
    sort === "oldest" || sort === "newest" || sort === "type" ? sort : "";
  const items = [...saved.issues];
  if (order) items.sort(compareByOrder(order));
  const slice = slicePage(items, page, SORTED_PAGE);
  return {
    ok: true,
    at: saved.at,
    stale: stale || undefined,
    total: items.length,
    page: slice.page,
    pages: slice.pages,
    items: slice.items,
    facets: saved.facets,
    aside: saved.aside,
  };
}

export async function searchAhiraSource(input: {
  q?: string;
  year?: string;
  until?: string;
  slug?: string;
  fresh?: boolean;
  page?: number;
  sort?: string;
}): Promise<import("@/lib/source-search").SourceResult> {
  const year = yearSpan(input.year, input.until);
  const slug = input.slug?.trim() || "";
  const page = Math.min(42, Math.max(1, Math.floor(input.page || 1)));
  const key = `${(input.q || "").trim().toLowerCase()}|${year}|${slug}`;
  const panorama = panoramaVersion();
  const cacheKey = key + "|" + panorama;
  const saved = ahiraCache.get(cacheKey);
  if (!input.fresh && saved && Date.now() - saved.at < DAY) return presentAhira(saved, input.sort, page, false);
  try {
    const collected = await collectAhira({ q: input.q, year, slug });
    const value: AhiraSaved = {
      at: Date.now(),
      issues: collected.issues,
      facets: collected.facets,
      aside: collected.notice,
    };
    ahiraCache.set(cacheKey, value);
    if (ahiraCache.size > 40) {
      const oldest = ahiraCache.keys().next().value;
      if (oldest) ahiraCache.delete(oldest);
    }
    return presentAhira(value, input.sort, page, false);
  } catch {
    if (saved) return presentAhira(saved, input.sort, page, true);
    return { ok: false };
  }
}
