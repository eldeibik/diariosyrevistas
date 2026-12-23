import { createServerFn } from "@tanstack/react-start";

export type AleLine = {
  slug: string;
  magazine: string;
  line: string;
};

function clean(input: { q?: string; slug?: string }) {
  return {
    q: typeof input?.q === "string" ? input.q.slice(0, 80) : "",
    slug: typeof input?.slug === "string" ? input.slug.slice(0, 80) : "",
  };
}

export const buscarAmericalee = createServerFn({ method: "GET" })
  .validator(clean)
  .handler(async ({ data }): Promise<AleLine[]> => {
    const { searchAmericaleeLines } = await import("./americalee.server");
    return searchAmericaleeLines(data.q, data.slug);
  });
