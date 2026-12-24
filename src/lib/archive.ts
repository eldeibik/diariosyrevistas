import { publicationType } from "@/data/publications";

export function readYear(value: unknown): string {
  const raw =
    typeof value === "number" && Number.isFinite(value)
      ? String(Math.trunc(value))
      : typeof value === "string"
        ? value
        : "";
  return /^(18|19|20)\d{2}$/.test(raw) ? raw : "";
}

export function yearSpan(from?: unknown, until?: unknown): string {
  const start = readYear(from);
  const end = readYear(until);
  if (!start && !end) return "";
  if (!start || !end || start === end) return start || end;
  const low = Math.min(Number(start), Number(end));
  const high = Math.max(Number(start), Number(end));
  return `[${low} TO ${high}]`;
}

export function cleanSpan(value?: string): string {
  if (!value) return "";
  if (/^(18|19|20)\d{2}$/.test(value)) return value;
  const range = /^\[((?:18|19|20)\d{2}) TO ((?:18|19|20)\d{2})\]$/.exec(value);
  if (!range) return "";
  return Number(range[1]) <= Number(range[2]) ? value : `[${range[2]} TO ${range[1]}]`;
}

export function yearHit(value: string | undefined, span: string): boolean {
  if (!span) return true;
  const year = value?.match(/^(18|19|20)\d{2}/)?.[0];
  if (!year) return false;
  const range = /^\[(\d{4}) TO (\d{4})\]$/.exec(span);
  if (!range) return year === span;
  const found = Number(year);
  return found >= Number(range[1]) && found <= Number(range[2]);
}

export function readPage(value: unknown): number {
  const n = typeof value === "number" ? value : typeof value === "string" ? Number(value) : 1;
  if (!Number.isFinite(n)) return 1;
  return Math.min(200, Math.max(1, Math.floor(n)));
}

export const PAGE_SIZE = 50;

export type IssueSort = "newest" | "oldest" | "popular";

export type ResultOrder = "" | "newest" | "oldest" | "type";

export function readOrder(value: unknown): ResultOrder {
  if (value === "newest" || value === "oldest" || value === "type") return value;
  return "";
}

function dayStamp(value?: string): number {
  const iso = value?.match(/^(\d{4})-(\d{2})-(\d{2})/);
  if (!iso) return 0;
  const month = Number(iso[2]);
  const day = Number(iso[3]);
  if (month < 1 || month > 12 || day < 1 || day > 31) return 0;
  return Number(iso[1]) * 10000 + month * 100 + day;
}

function compactStamp(value?: string): number {
  const match = value?.match(/(18|19|20)(\d{2})(\d{2})(\d{2})/);
  if (!match) return 0;
  return dayStamp(`${match[1]}${match[2]}-${match[3]}-${match[4]}`);
}

const MONTH_NUMBER: Record<string, number> = {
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

function spanishStamp(value?: string): number {
  if (!value) return 0;
  const text = value
    .toLowerCase()
    .normalize("NFD")
    .replace(/\p{M}/gu, "");
  const match = text.match(
    /(\d{1,2})(?:\s+de)?\s+(enero|febrero|marzo|abril|mayo|junio|julio|agosto|septiembre|setiembre|octubre|noviembre|diciembre)(?:\s+de)?\s+((?:18|19|20)\d{2})/,
  );
  if (!match) return 0;
  const day = Number(match[1]);
  const month = MONTH_NUMBER[match[2]];
  const year = Number(match[3]);
  if (!month || day < 1 || day > 31) return 0;
  return year * 10000 + month * 100 + day;
}

function printedStamp(extra?: string): number {
  return compactStamp(extra) || spanishStamp(extra);
}

function formatStamp(stamp: number): string {
  const year = Math.floor(stamp / 10000);
  const month = Math.floor((stamp % 10000) / 100);
  const day = stamp % 100;
  if (month < 1 || month > 12 || day < 1 || day > 31) return String(year);
  return new Intl.DateTimeFormat("es-AR", {
    day: "numeric",
    month: "short",
    year: "numeric",
    timeZone: "UTC",
  }).format(new Date(Date.UTC(year, month - 1, day)));
}

function isNewYearPlaceholder(date?: string): boolean {
  return !!date && /^(?:18|19|20)\d{2}-01-01/.test(date);
}

export function dateStamp(date?: string, extra?: string): number {
  const printed = printedStamp(extra);
  if (printed) return printed;
  if (isNewYearPlaceholder(date)) return 0;
  const precise = dayStamp(date);
  if (precise) return precise;
  const month = date?.match(/^(\d{4})-(\d{2})$/);
  if (month && Number(month[2]) >= 1 && Number(month[2]) <= 12) return Number(month[1]) * 10000 + Number(month[2]) * 100 + 1;
  if (date && /^(18|19|20)\d{2}$/.test(date)) return Number(date) * 10000 + 100 + 1;
  return 0;
}

function compareDates(a: Issue, b: Issue, direction: "newest" | "oldest"): number {
  const left = dateStamp(a.date, `${a.id} ${a.title}`);
  const right = dateStamp(b.date, `${b.id} ${b.title}`);
  if (!left && !right) {
    const byTitle = a.title.localeCompare(b.title, "es");
    return direction === "oldest" ? byTitle : -byTitle;
  }
  if (!left || !right) return left ? -1 : 1;
  if (left !== right) return direction === "oldest" ? left - right : right - left;
  return a.title.localeCompare(b.title, "es");
}

const TYPE_RANK: Record<string, number> = {
  Diarios: 0,
  Interior: 1,
  Revistas: 2,
  Humor: 3,
  Cultura: 4,
  "Siglo XIX": 5,
  Oficial: 6,
  Ahira: 7,
  Otras: 8,
};

export function compareByOrder(order: Exclude<ResultOrder, "">) {
  return (a: Issue, b: Issue) => {
    if (order === "type") {
      const rank = (TYPE_RANK[publicationType(a)] ?? 9) - (TYPE_RANK[publicationType(b)] ?? 9);
      if (rank) return rank;
      const name = (a.pubName || "").localeCompare(b.pubName || "", "es");
      if (name) return name;
      return compareDates(a, b, "newest");
    }
    return compareDates(a, b, order);
  };
}

export function orderItems<T extends IssueResult>(result: T, order: ResultOrder): T {
  if (!order || !result.ok) return result;
  return { ...result, items: [...result.items].sort(compareByOrder(order)) };
}

export type Issue = {
  id: string;
  title: string;
  date?: string;
  collections: string[];
  excerpt?: string;
  page?: number;
  image?: string;
  pdf?: string;
  href?: string;
  pubName?: string;
  pubSlug?: string;
};

export type IssuePage = {
  ok: true;
  total: number;
  page: number;
  pages: number;
  items: Issue[];
  notice?: string;
};

export type IssueFailure = {
  ok: false;
  message: string;
};

export type IssueResult = IssuePage | IssueFailure;

export type PubFacet = {
  id: string;
  name: string;
  count: number;
};

export function coverUrl(id: string): string {
  return `https://archive.org/services/img/${encodeURIComponent(id)}`;
}

export function detailsUrl(id: string): string {
  return `https://archive.org/details/${encodeURIComponent(id)}`;
}

export function embedUrl(id: string, page?: number, query?: string): string {
  const base = `https://archive.org/embed/${encodeURIComponent(id)}`;
  const term = searchFragment(query);
  const parts: string[] = [];
  if (page != null && Number.isFinite(page) && page >= 0) {
    parts.push("page", `n${Math.floor(page)}`);
  }
  parts.push("mode", "1up");
  if (term) parts.push("search", term);
  return `${base}#${parts.join("/")}`;
}

export function searchFragment(query?: string): string {
  const term = query?.replace(/\//g, " ").replace(/\s+/g, " ").trim().slice(0, 80) ?? "";
  if (term.length < 2) return "";
  return encodeURIComponent(term).replace(/%20/g, "+");
}

export function collectionNames(query: string): string[] | null {
  const parts = query
    .replace(/[()]/g, " ")
    .split(/\s+OR\s+/i)
    .map((part) => part.trim())
    .filter(Boolean);
  if (!parts.length) return null;
  const names: string[] = [];
  for (const part of parts) {
    const match = /^collection:([A-Za-z0-9_-]+)$/.exec(part);
    if (!match) return null;
    names.push(match[1]);
  }
  return names;
}

export function sharesNoteIndex(query: string): boolean {
  return collectionNames(query) !== null || /^identifier:[A-Za-z0-9_-]+\*?$/.test(query);
}

export function searchParts(raw: string): { phrases: string[]; words: string[] } {
  const trimmed = raw
    .replace(/[“”„‟«»]/g, '"')
    .trim()
    .slice(0, 80);
  const phrases: string[] = [];
  // Keep dots: initials such as "a." are part of the phrase ("jose a. ferreyra").
  const rest = trimmed.replace(/"([^"]+)"/g, (_, phrase: string) => {
    const clean = phrase
      .replace(/[^\p{L}\p{N}\s.]/gu, " ")
      .replace(/(^|\s)\.+/g, "$1")
      .replace(/\s+/g, " ")
      .trim();
    if (clean.replace(/[^\p{L}\p{N}]/gu, "").length >= 2) phrases.push(clean);
    return " ";
  });
  const words = rest
    .split(/\s+/)
    .map((token) => {
      const bare = token.replace(/[^\p{L}\p{N}.]/gu, "");
      // A single-letter initial ("a.") is kept (without the dot, which the
      // full-text backend rejects in unquoted terms) instead of being dropped.
      if (/^\p{L}\.$/u.test(bare)) return bare.slice(0, 1);
      const word = bare.replace(/\./g, "");
      return word.length >= 2 ? word : "";
    })
    .filter((word) => word && !/^(and|or|not)$/i.test(word))
    .slice(0, 6);
  return { phrases, words };
}

export function noteClause(raw: string): string {
  const { phrases, words } = searchParts(raw);
  return [...phrases.map((phrase) => `"${phrase}"`), ...words].join(" ");
}

export function pageLabel(page?: number): string | null {
  if (page == null || !Number.isFinite(page)) return null;
  if (page <= 0) return "Portada";
  return `Pág. ${page}`;
}

export function sanitizeText(raw: string): string {
  return raw
    .replace(/[+\-&|!(){}[\]^"~*?:\\/<>]/g, " ")
    .replace(/\s+/g, " ")
    .trim()
    .slice(0, 80);
}

export function formatIssueDate(date?: string, title?: string, id?: string): string {
  const printed = printedStamp(`${id ?? ""} ${title ?? ""}`);
  if (printed) return formatStamp(printed);
  if (isNewYearPlaceholder(date)) return date!.slice(0, 4);
  if (date && /^(18|19|20)\d{2}$/.test(date)) return date;
  const monthOnly = date?.match(/^((?:18|19|20)\d{2})-(\d{2})$/);
  if (monthOnly) {
    const year = Number(monthOnly[1]);
    const month = Number(monthOnly[2]);
    if (month >= 1 && month <= 12) {
      return new Intl.DateTimeFormat("es-AR", {
        month: "long",
        year: "numeric",
        timeZone: "UTC",
      }).format(new Date(Date.UTC(year, month - 1, 1)));
    }
  }
  const iso = date?.slice(0, 10);
  if (iso && /^\d{4}-\d{2}-\d{2}$/.test(iso)) {
    const [year, month, day] = iso.split("-").map(Number);
    if (month >= 1 && month <= 12 && day >= 1 && day <= 31) {
      return new Intl.DateTimeFormat("es-AR", {
        day: "numeric",
        month: "short",
        year: "numeric",
        timeZone: "UTC",
      }).format(new Date(Date.UTC(year, month - 1, day)));
    }
  }
  const compact = title?.match(/(18|19|20)\d{2}(\d{2})(\d{2})/);
  if (compact) {
    const year = Number(compact[0].slice(0, 4));
    const month = Number(compact[2]);
    const day = Number(compact[3]);
    if (month >= 1 && month <= 12 && day >= 1 && day <= 31) {
      return new Intl.DateTimeFormat("es-AR", {
        day: "numeric",
        month: "short",
        year: "numeric",
        timeZone: "UTC",
      }).format(new Date(Date.UTC(year, month - 1, day)));
    }
  }
  return title?.trim() || "Ejemplar";
}
