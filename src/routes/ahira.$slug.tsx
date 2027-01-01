import { createFileRoute, Link, notFound, stripSearchParams, useNavigate } from "@tanstack/react-router";
import { IssueBrowser } from "@/components/issue-browser";
import { TopBar } from "@/components/top-bar";
import { getAhiraMag } from "@/data/ahira";
import { searchAhira } from "@/lib/ahira.functions";
import { readPage, readYear } from "@/lib/archive";
import { ahiraMeta } from "@/lib/seo";

type MagSearch = {
  q: string;
  year: string;
  page: number;
  item: string;
  hoja?: number;
};

export const Route = createFileRoute("/ahira/$slug")({
  validateSearch: (search: Record<string, unknown>): MagSearch => ({
    q: typeof search.q === "string" ? search.q.slice(0, 80) : "",
    year: readYear(search.year),
    page: readPage(search.page),
    item: typeof search.item === "string" ? search.item.slice(0, 240) : "",
    hoja:
      (typeof search.hoja === "string" || typeof search.hoja === "number") && /^\d{1,4}$/.test(String(search.hoja))
        ? Number(search.hoja)
        : 0,
  }),
  search: {
    middlewares: [stripSearchParams({ q: "", year: "", page: 1, item: "", hoja: 0 })],
  },
  loaderDeps: ({ search }) => ({
    q: search.q,
    year: search.year,
    page: search.page,
    rev: 5,
  }),
  staleTime: 0,
  loader: async ({ params, deps }) => {
    if (!getAhiraMag(params.slug)) throw notFound();
    try {
      return await searchAhira({
        data: { slug: params.slug, q: deps.q, year: deps.year, page: deps.page },
      });
    } catch (error) {
      console.error("[ahira]", error);
      return {
        ok: false as const,
        message: "No se pudo leer el texto de la revista. Probá de nuevo.",
      };
    }
  },
  head: ({ params }) => {
    const mag = getAhiraMag(params.slug);
    return mag ? ahiraMeta(mag) : { meta: [{ title: "Ahira" }] };
  },
  pendingComponent: Pending,
  notFoundComponent: Missing,
  component: MagazinePage,
});

function MagazinePage() {
  const mag = getAhiraMag(Route.useParams().slug);
  const search = Route.useSearch();
  const result = Route.useLoaderData();
  const navigate = useNavigate({ from: Route.fullPath });
  if (!mag) return <Missing />;
  const notes = search.q.trim().length >= 2;

  return (
    <div className="min-h-screen">
      <TopBar />
      <main className="mx-auto max-w-6xl px-4 pb-16">
        <Link
          to="/ahira"
          search={{ q: "", year: "" }}
          className="mt-4 inline-flex min-h-11 items-center text-sm text-muted"
        >
          Ahira
        </Link>
        <p className="mt-2 text-xs tracking-widest text-stamp uppercase">{mag.years}</p>
        <h1 className="nameplate mt-2 text-5xl sm:text-7xl">{mag.name}</h1>
        {mag.blurb ? <p className="mt-3 max-w-xl text-muted">{mag.blurb}</p> : null}
        <p className="mt-3 max-w-xl text-sm text-muted">
          La palabra busca en el texto de los PDF y en el sumario. El año deja solo los ejemplares de esa fecha.
        </p>
        <form key={`${search.q}|${search.year}`} method="get" className="mt-6 grid gap-3 sm:grid-cols-[1fr_8rem]">
          <label className="block sm:col-span-2">
            <span className="text-xs tracking-widest text-muted uppercase">Palabra</span>
            <input
              name="q"
              defaultValue={search.q}
              className="mt-1 h-12 w-full border border-ink bg-sheet px-3 text-base outline-none"
            />
          </label>
          <label className="block">
            <span className="text-xs tracking-widest text-muted uppercase">Año</span>
            <input
              name="year"
              inputMode="numeric"
              defaultValue={search.year}
              className="mt-1 h-12 w-full border border-ink bg-sheet px-3 text-base outline-none"
            />
          </label>
          <div className="flex items-end gap-3">
            <button
              type="submit"
              className="min-h-11 bg-ink px-4 text-sm text-paper transition-transform duration-150 ease-out active:scale-[0.96]"
            >
              Buscar
            </button>
            {search.q || search.year ? (
              <button
                type="button"
                className="min-h-11 px-2 text-sm text-muted"
                onClick={() => void navigate({ search: { q: "", year: "", page: 1, item: "" } })}
              >
                Limpiar
              </button>
            ) : null}
          </div>
        </form>
        <IssueBrowser
          result={result}
          page={search.page}
          onPage={(page) => void navigate({ search: (prev) => ({ ...prev, page }) })}
          activeId={search.item}
          onOpen={(item) => void navigate({ search: (prev) => ({ ...prev, item, hoja: 0 }) })}
          onClose={() => void navigate({ search: (prev) => ({ ...prev, item: "", hoja: 0 }) })}
          fallbackSlug={`ahira:${mag.slug}`}
          fallbackName={mag.name}
          kind={notes ? "notes" : "issues"}
          term={notes ? search.q : ""}
          emptyHint={
            notes
              ? "No está en los ejemplares leídos ni en el sumario de esta revista."
              : "No hay ejemplares de esta revista para ese filtro."
          }
          onlyListed
        />
      </main>
    </div>
  );
}

function Pending() {
  const mag = getAhiraMag(Route.useParams().slug);
  return (
    <div className="min-h-screen">
      <TopBar />
      <main className="mx-auto max-w-6xl px-4 py-8">
        <h1 className="nameplate text-5xl">{mag?.name ?? "Ahira"}</h1>
        <p className="mt-3 text-sm text-muted">Abriendo los ejemplares…</p>
        <div className="mt-6 grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
          {Array.from({ length: 8 }, (_, index) => (
            <div key={index} className="aspect-3/4 animate-pulse border border-rule bg-sheet" />
          ))}
        </div>
      </main>
    </div>
  );
}

function Missing() {
  return (
    <div className="min-h-screen">
      <TopBar />
      <main className="mx-auto max-w-6xl px-4 py-16">
        <h1 className="nameplate text-5xl">No está en Ahira</h1>
        <Link to="/ahira" search={{ q: "", year: "" }} className="mt-4 inline-flex min-h-11 items-center text-stamp">
          Volver al archivo
        </Link>
      </main>
    </div>
  );
}
