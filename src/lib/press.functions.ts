import { createServerFn } from "@tanstack/react-start";
import type { SourceResult } from "@/lib/source-search";

function clean(input: { q?: string; year?: string; until?: string; scope?: string; fresh?: boolean; page?: number; sort?: string }) {
  const page = typeof input?.page === "number" ? input.page : Number(input?.page);
  return {
    q: typeof input?.q === "string" ? input.q.slice(0, 80) : "",
    year: typeof input?.year === "string" ? input.year.slice(0, 8) : "",
    until: typeof input?.until === "string" ? input.until.slice(0, 8) : "",
    scope: typeof input?.scope === "string" ? input.scope.slice(0, 80) : "",
    fresh: input?.fresh === true,
    page: Number.isFinite(page) ? Math.min(200, Math.max(1, Math.floor(page))) : 1,
    sort: input?.sort === "oldest" || input?.sort === "newest" || input?.sort === "type" ? input.sort : "",
  };
}

export const buscarDiarios = createServerFn({ method: "GET" })
  .validator(clean)
  .handler(async ({ data }): Promise<SourceResult> => {
    const { searchPress } = await import("./press.server");
    return searchPress("diarios", data);
  });

export const buscarRevistasArchive = createServerFn({ method: "GET" })
  .validator(clean)
  .handler(async ({ data }): Promise<SourceResult> => {
    const { searchPress } = await import("./press.server");
    return searchPress("revistas", data);
  });
