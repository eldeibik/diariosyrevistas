import { withPrintedDates } from "@/lib/ficha-notes.server";
import { searchArchive } from "@/lib/archive-search.server";
import type { SourceResult } from "@/lib/source-search";

type Kind = "diarios" | "revistas";

export async function searchPress(
  kind: Kind,
  input: { q: string; year?: string; until?: string; scope?: string; fresh?: boolean; page?: number; sort?: string },
): Promise<SourceResult> {
  const result = await searchArchive(kind, input);
  if (kind === "revistas" && !input.scope?.trim() && (input.page ?? 1) <= 1) {
    const { peloGlobalHits } = await import("./pelo.server");
    const { yearSpan } = await import("@/lib/archive");
    try {
      const hits = await peloGlobalHits(input.q, yearSpan(input.year, input.until));
      if (hits.length) {
        if (!result.ok) {
          return {
            ok: true,
            at: Date.now(),
            total: hits.length,
            page: 1,
            pages: 1,
            items: hits,
            facets: [{ id: "pelo", name: "Pelo", count: hits.length }],
          };
        }
        const merged = { ...result, items: [...result.items], facets: result.facets.map((f) => ({ ...f })) };
        merged.items.push(...hits);
        merged.total += hits.length;
        const facet = merged.facets.find((f) => f.id === "pelo");
        if (facet) facet.count += hits.length;
        else merged.facets.push({ id: "pelo", name: "Pelo", count: hits.length });
        merged.facets.sort((a, b) => b.count - a.count);
        if (merged.items.length) merged.items = await withPrintedDates(merged.items);
        return merged;
      }
    } catch (error) {
      console.error("[pelo] búsqueda global", error);
    }
  }
  if (!result.ok) return result;
  if (result.items.length) {
    result.items = await withPrintedDates(result.items);
  }
  return result;
}
