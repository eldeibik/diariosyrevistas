import { createServerFn } from "@tanstack/react-start";
import type { IssueResult, ResultOrder } from "@/lib/archive";
import type { SourceResult } from "@/lib/source-search";

export const searchAhira = createServerFn({ method: "GET" })
  .validator((input: { slug?: string; q?: string; year?: string; page?: number; sort?: ResultOrder }) => input)
  .handler(async ({ data }): Promise<IssueResult> => {
    const { searchAhiraIssues } = await import("./ahira.server");
    return searchAhiraIssues(data);
  });

export const buscarAhira = createServerFn({ method: "GET" })
  .validator((input: { q?: string; year?: string; until?: string; slug?: string; fresh?: boolean; page?: number; sort?: string }) => ({
    q: typeof input?.q === "string" ? input.q.slice(0, 80) : "",
    year: typeof input?.year === "string" ? input.year.slice(0, 8) : "",
    until: typeof input?.until === "string" ? input.until.slice(0, 8) : "",
    slug: typeof input?.slug === "string" ? input.slug.slice(0, 80) : "",
    fresh: input?.fresh === true,
    page: Number.isFinite(Number(input?.page)) ? Math.min(42, Math.max(1, Math.floor(Number(input?.page)))) : 1,
    sort: input?.sort === "oldest" || input?.sort === "newest" || input?.sort === "type" ? input.sort : "",
  }))
  .handler(async ({ data }): Promise<SourceResult> => {
    const { searchAhiraSource } = await import("./ahira.server");
    return searchAhiraSource(data);
  });
