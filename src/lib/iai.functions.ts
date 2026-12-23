import { createServerFn } from "@tanstack/react-start";
import type { IaiSearchResult } from "@/lib/iai-search";

function clean(input: { q?: string; pi?: string }) {
  return {
    q: typeof input?.q === "string" ? input.q.slice(0, 80) : "",
    pi: typeof input?.pi === "string" ? input.pi.slice(0, 32) : "",
  };
}

async function run(data: { q: string; pi: string }): Promise<IaiSearchResult> {
  const { searchIaiRecords } = await import("./iai.server");
  return searchIaiRecords(data);
}

export const searchIai = createServerFn({ method: "GET" })
  .validator(clean)
  .handler(({ data }) => run(data));

export const buscarIAI = createServerFn({ method: "GET" })
  .validator(clean)
  .handler(({ data }) => run(data));
