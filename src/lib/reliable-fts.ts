import type { Issue } from "@/lib/archive";

const FTS = "https://be-api.us.archive.org/ia-pub-fts-api";
const TIMEOUT = 15000;
const RETRY_WAIT = 2000;

export type FtsPage = {
  total: number;
  hits: { score: number; issue: Issue }[];
  years: { year: number; count: number }[];
  other: number;
};

function asList(value: unknown): string[] {
  if (typeof value === "string") return [value];
  if (Array.isArray(value)) return value.filter((item): item is string => typeof item === "string");
  return [];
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
  const flat = highlights.slice(0, 2).join(" … ").replace(/\s+/g, " ").trim();
  if (!flat) return undefined;
  if (flat.length <= 280) return flat;
  let cut = flat.slice(0, 280);
  const open = cut.split("{{{").length - 1;
  const close = cut.split("}}}").length - 1;
  if (open > close) cut += "}}}";
  return `${cut.trim()}…`;
}

function parseFts(payload: {
  hits?: { total?: number; hits?: Record<string, unknown>[] };
  aggregations?: { "top-year"?: { sum_other_doc_count?: number; buckets?: { key?: number | string; doc_count?: number }[] } };
}): FtsPage {
  const rows = payload.hits?.hits ?? [];
  const hits: FtsPage["hits"] = [];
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
  const years: FtsPage["years"] = [];
  for (const bucket of payload.aggregations?.["top-year"]?.buckets ?? []) {
    const year = Number(bucket.key);
    const count = Number(bucket.doc_count);
    if (year >= 1700 && year <= 2100 && count > 0) years.push({ year, count });
  }
  return {
    total: payload.hits?.total ?? hits.length,
    hits,
    years,
    other: Number(payload.aggregations?.["top-year"]?.sum_other_doc_count) || 0,
  };
}

async function once(query: string, from: number, size: number): Promise<FtsPage | "rejected"> {
  const params = new URLSearchParams();
  params.set("q", query);
  params.set("size", String(size));
  params.set("from", String(from));
  params.set("scroll", "false");
  const response = await fetch(`${FTS}?${params.toString()}`, {
    headers: {
      Accept: "application/json",
      "User-Agent": "DiariosYRevistas/1.0 (hemeroteca argentina)",
    },
    signal: AbortSignal.timeout(TIMEOUT),
  });
  if (response.status === 400 || response.status === 404 || response.status === 422) return "rejected";
  if (!response.ok) throw new Error(String(response.status));
  return parseFts(
    (await response.json()) as {
      hits?: { total?: number; hits?: Record<string, unknown>[] };
      aggregations?: { "top-year"?: { sum_other_doc_count?: number; buckets?: { key?: number | string; doc_count?: number }[] } };
    },
  );
}

export async function reliableFts(query: string, from: number, size: number): Promise<FtsPage | "rejected" | null> {
  try {
    return await once(query, from, size);
  } catch {
    await new Promise((resolve) => setTimeout(resolve, RETRY_WAIT));
    try {
      return await once(query, from, size);
    } catch {
      return null;
    }
  }
}
