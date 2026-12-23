import { withPrintedDates } from "@/lib/ficha-notes.server";
import { searchArchive } from "@/lib/archive-search.server";
import type { SourceResult } from "@/lib/source-search";

type Kind = "diarios" | "revistas";

export async function searchPress(
  kind: Kind,
  input: { q: string; year?: string; until?: string; scope?: string; fresh?: boolean; page?: number; sort?: string },
): Promise<SourceResult> {
  const result = await searchArchive(kind, input);
  if (!result.ok) return result;
  if (result.items.length) {
    result.items = await withPrintedDates(result.items);
  }
  return result;
}
