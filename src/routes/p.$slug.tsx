import { createFileRoute, Link, notFound, stripSearchParams, useNavigate, useRouter } from "@tanstack/react-router";
import { IssueBrowser } from "@/components/issue-browser";
import { TopBar } from "@/components/top-bar";
import { getPublication, opensFromTheStart } from "@/data/publications";
import { searchIssues, searchNotes } from "@/lib/archive.functions";
import { readPage, readYear, sharesNoteIndex, type IssueSort } from "@/lib/archive";
import { publicationMeta } from "@/lib/seo";

type PubSearch = {
  q: string;
  nota: string;
  year: string;
  page: number;
  sort: IssueSort | "" | "relevance";
  item: string;
  hoja?: number;
};

export const Route = createFileRoute("/p/$slug")({
  validateSearch: (search: Record<string, unknown>): PubSearch => ({
    q: typeof search.q === "string" ? search.q.slice(0, 80) : "",
    nota: typeof search.nota === "string" ? search.nota.slice(0, 80) : "",
    year: readYear(search.year),
    page: readPage(search.page),
    sort:
      search.sort === "oldest" || search.sort === "newest" || search.sort === "popular" || search.sort === "relevance"
        ? search.sort
        : "",
    item: typeof search.item === "string" ? search.item.slice(0, 240) : "",
    hoja:
      (typeof search.hoja === "string" || typeof search.hoja === "number") && /^\d{1,4}$/.test(String(search.hoja))
        ? Number(search.hoja)
        : 0,
  }),
  search: {
    middlewares: [stripSearchParams({ q: "", nota: "", year: "", page: 1, sort: "", item: "", hoja: 0 })],
  },
  loaderDeps: ({ search }) => ({
    q: search.q,
    nota: search.nota,
    year: search.year,
    page: search.page,
    sort: search.sort,
  }),
  loader: async ({ params, deps }) => {
    const pub = getPublication(params.slug);
    if (!pub) throw notFound();
    try {
      if (deps.nota.trim().length >= 2) {
        return await searchNotes({
          data: {
            scope: pub.slug,
            q: deps.nota,
            page: deps.page,
            year: deps.year,
            sort: deps.sort === "oldest" || deps.sort === "newest" ? deps.sort : "relevance",
          },
        });
      }
      return await searchIssues({
        data: {
          scope: pub.slug,
          q: deps.q,
          year: deps.year,
          page: deps.page,
          sort: deps.sort === "oldest" || deps.sort === "newest" || deps.sort === "popular" ? deps.sort : "",
        },
      });
    } catch {
      return { ok: false as const, message: "El archivo no contestó. Probá de nuevo en un momento." };
    }
  },
  head: ({ params }) => {
    const pub = getPublication(params.slug);
    return pub
      ? publicationMeta(pub)
      : { meta: [{ title: "Diarios y revistas" }] };
  },
  pendingComponent: Pending,
  notFoundComponent: Missing,
  component: PublicationPage,
});

function PublicationPage() {
  const pub = getPublication(Route.useParams().slug);
  const search = Route.useSearch();
  const result = Route.useLoaderData() ?? {
    ok: false as const,
    message: "El archivo no contestó. Probá de nuevo en un momento.",
  };
  const navigate = useNavigate({ from: Route.fullPath });
  const router = useRouter();
  if (!pub) return <Missing />;

  const notes = search.nota.trim().length >= 2;
  const sort = notes
    ? search.sort === "oldest" || search.sort === "newest"
      ? search.sort
      : "relevance"
    : search.sort || (!pub.dated ? "popular" : opensFromTheStart(pub) ? "oldest" : "newest");
  const ownText = pub.slug !== "el-grafico" && !sharesNoteIndex(pub.query);

  const go = (patch: Partial<PubSearch>) => {
    void navigate({
      search: (prev) => ({ ...prev, page: 1, item: "", ...patch }),
    });
  };

  return (
    <div className="min-h-screen">
      <TopBar />
      <main className="mx-auto max-w-6xl px-4 pb-16">
        <Link to="/" className="mt-4 inline-flex min-h-11 items-center text-sm text-muted">
          Volver al mostrador
        </Link>
        <p className="mt-2 text-xs tracking-widest text-stamp uppercase">
          {pub.city} · {pub.rhythm}
        </p>
        <h1 className="nameplate mt-2 text-5xl sm:text-7xl">{pub.masthead}</h1>
        <p className="mt-3 max-w-xl text-muted">{pub.blurb}</p>
        <p className="mt-1 text-sm">
          {pub.years}
          {pub.badge ? ` · ${pub.badge}` : ""}
        </p>
        {pub.note ? <p className="mt-2 max-w-xl text-sm text-muted">{pub.note}</p> : null}
        <p className="mt-3 max-w-xl text-sm text-muted">
          {pub.slug === "pelo"
            ? "La palabra busca dentro de las notas, en el texto leído de los PDF de revistapelo.com.ar. Si ponés un año,"
            : "La palabra busca dentro de las notas, en el texto que Archive.org leyó. Si ponés un año,"}
          deja solo ese año y después ordena. Sin palabra, el año lista las tapas de ese año.
        </p>

        <form
          key={`${search.q}|${search.nota}|${search.year}|${sort}`}
          className="mt-6 grid gap-3 sm:grid-cols-[1fr_8rem_11rem]"
          onSubmit={(event) => {
            event.preventDefault();
            const data = new FormData(event.currentTarget);
            go({
              q: String(data.get("q") || ""),
              nota: String(data.get("nota") || ""),
              year: String(data.get("year") || ""),
              sort: String(data.get("sort") || "") as PubSearch["sort"],
            });
          }}
        >
          <label className="block sm:col-span-3">
            <span className="text-xs tracking-widest text-muted uppercase">Palabra en la nota</span>
            <input
              name="nota"
              defaultValue={search.nota}
              className="mt-1 h-12 w-full border border-ink bg-sheet px-3 text-base outline-none"
            />
          </label>
          <label className="block">
            <span className="text-xs tracking-widest text-muted uppercase">Fecha o número</span>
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
          <label className="block">
            <span className="text-xs tracking-widest text-muted uppercase">Orden</span>
            <select
              name="sort"
              defaultValue={sort}
              className="mt-1 h-12 w-full border border-ink bg-sheet px-3 text-base outline-none"
            >
              {notes ? (
                <>
                  <option value="relevance">Relevancia</option>
                  <option value="oldest">Más viejos</option>
                  <option value="newest">Más nuevos</option>
                </>
              ) : (
                <>
                  <option value="newest">Más nuevos</option>
                  <option value="oldest">Más viejos</option>
                  <option value="popular">Más vistos</option>
                </>
              )}
            </select>
          </label>
          <div className="flex gap-3 sm:col-span-3">
            <button
              type="submit"
              className="min-h-11 bg-ink px-4 text-sm text-paper transition-transform duration-150 ease-out active:scale-[0.96]"
            >
              Buscar
            </button>
            {search.q || search.nota || search.year ? (
              <button
                type="button"
                className="min-h-11 px-2 text-sm text-muted"
                onClick={() => go({ q: "", nota: "", year: "" })}
              >
                Limpiar
              </button>
            ) : null}
          </div>
        </form>

        {notes && ownText ? (
          <p className="mt-4 max-w-xl text-sm text-muted">
            Esta ficha no está en la búsqueda general. Acá sí se revisa su texto.
          </p>
        ) : null}

        {notes && !result.ok ? (
          <div className="mt-6 border border-rule bg-sheet px-4 py-8">
            <p className="nameplate text-3xl">No respondió</p>
            <p className="mt-2 text-sm text-muted">Archive.org no contestó.</p>
            <button
              type="button"
              onClick={() => void router.invalidate()}
              className="mt-4 min-h-11 border border-ink px-4 text-sm transition-transform duration-150 ease-out active:scale-[0.96]"
            >
              Reintentar
            </button>
          </div>
        ) : (
          <IssueBrowser
            result={result}
            page={search.page}
            onPage={(page) => void navigate({ search: (prev) => ({ ...prev, page }) })}
            activeId={search.item}
            onOpen={(item) => void navigate({ search: (prev) => ({ ...prev, item, hoja: 0 }) })}
            onClose={() => void navigate({ search: (prev) => ({ ...prev, item: "", hoja: 0 }) })}
            fallbackSlug={pub.slug}
            fallbackName={pub.name}
            kind={notes ? "notes" : "issues"}
            term={notes ? search.nota : ""}
            linkTo={(issue) => (issue.href && /^https?:\/\//i.test(issue.href) ? issue.href : null)}
          />
        )}
      </main>
    </div>
  );
}

function Pending() {
  const pub = getPublication(Route.useParams().slug);
  return (
    <div className="min-h-screen">
      <TopBar />
      <main className="mx-auto max-w-6xl px-4 py-8">
        <h1 className="nameplate text-5xl">{pub?.masthead ?? "Buscando…"}</h1>
        <p className="mt-3 text-sm text-muted">Buscando en el archivo. Puede tardar unos segundos.</p>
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
        <h1 className="nameplate text-5xl">No está en el archivo</h1>
        <Link to="/" className="mt-4 inline-flex min-h-11 items-center text-stamp">
          Volver al mostrador
        </Link>
      </main>
    </div>
  );
}
