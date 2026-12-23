import { createFileRoute, Link, notFound, redirect, stripSearchParams } from "@tanstack/react-router";
import { Cover } from "@/components/cover";
import { IaiHits } from "@/components/iai-hits";
import { TopBar } from "@/components/top-bar";
import { getIai, iaiCountLabel, iaiDest } from "@/data/iai";
import { pageMeta } from "@/lib/seo";

export const Route = createFileRoute("/iai/$slug")({
  validateSearch: (search: Record<string, unknown>) => ({
    q: typeof search.q === "string" ? search.q.slice(0, 80) : "",
  }),
  search: {
    middlewares: [stripSearchParams({ q: "" })],
  },
  beforeLoad: ({ params, search }) => {
    const title = getIai(params.slug);
    if (!title) throw notFound();
    if (search.q.trim().length >= 2) return;
    const dest = iaiDest(title);
    if (dest.kind === "p") {
      throw redirect({
        to: "/p/$slug",
        params: { slug: dest.slug },
        search: { q: "", nota: "", year: "", page: 1, sort: "", item: "" },
      });
    }
    if (dest.kind === "ahira") {
      throw redirect({
        to: "/ahira/$slug",
        params: { slug: dest.slug },
        search: { q: "", year: "", page: 1, item: "" },
      });
    }
  },
  head: ({ params }) => {
    const title = getIai(params.slug);
    if (!title) return { meta: [{ title: "IAI" }] };
    const place = title.lugar ? `${title.lugar}. ` : "";
    const sub = title.subtitulo ? `${title.subtitulo}. ` : "";
    return pageMeta({
      title: `${title.titulo} · IAI`,
      description: `${title.titulo}. ${sub}${place}${title.anios}. ${iaiCountLabel(title.numeros)} en el Ibero-Amerikanisches Institut.`,
      path: `/iai/${title.slug}`,
      image: title.portada,
    });
  },
  notFoundComponent: Missing,
  component: IaiPage,
});

function IaiPage() {
  const title = getIai(Route.useParams().slug);
  const search = Route.useSearch();
  if (!title) return <Missing />;

  return (
    <div className="min-h-screen">
      <TopBar />
      <main className="mx-auto max-w-6xl px-4 pb-16">
        <Link to="/iai" className="mt-4 inline-flex min-h-11 items-center text-sm text-muted">
          IAI
        </Link>
        <p className="mt-4 text-xs tracking-widest text-stamp uppercase">{title.lugar || "Berlín"}</p>
        <h1 className="nameplate mt-2 text-5xl text-balance sm:text-7xl">{title.titulo}</h1>
        {title.subtitulo ? <p className="mt-3 max-w-xl text-muted">{title.subtitulo}</p> : null}
        <p className="mt-3 text-sm text-muted">
          {title.anios || "Sin fecha"} · {iaiCountLabel(title.numeros)}
        </p>
        <div className="mt-6 flex flex-col gap-6 sm:flex-row sm:items-start">
          <div className="aspect-3/4 w-40 shrink-0 overflow-hidden border border-rule bg-paper sm:w-52">
            <Cover
              id=""
              src={title.portada}
              alt={`Tapa de ${title.titulo}`}
              initial={title.titulo}
              className="h-full w-full object-cover object-top"
            />
          </div>
          <div className="min-w-0 flex-1">
            <a
              href={title.url}
              target="_blank"
              rel="noreferrer"
              className="inline-flex min-h-11 items-center bg-ink px-4 text-sm text-paper"
            >
              Ver en el IAI
            </a>
            <p className="mt-4 max-w-xl text-sm text-muted">
              La palabra busca dentro de esta revista, en el texto digitalizado en Berlín.
            </p>
            <form method="get" className="mt-4 flex flex-col gap-3 sm:flex-row sm:items-end">
              <label className="block min-w-0 flex-1">
                <span className="text-xs tracking-widest text-muted uppercase">Palabra</span>
                <input
                  name="q"
                  defaultValue={search.q}
                  className="mt-1 h-12 w-full border border-ink bg-sheet px-3 text-base outline-none"
                />
              </label>
              <button
                type="submit"
                className="min-h-11 bg-ink px-4 text-sm text-paper transition-transform duration-150 ease-out active:scale-[0.96]"
              >
                Buscar
              </button>
            </form>
          </div>
        </div>
        <IaiHits q={search.q} pi={title.pi} heading="En esta revista" />
      </main>
    </div>
  );
}

function Missing() {
  return (
    <main className="mx-auto flex min-h-screen max-w-xl flex-col justify-center gap-4 px-6">
      <h1 className="nameplate text-4xl">Esa revista no está</h1>
      <Link to="/iai" className="text-sm underline">
        Volver al IAI
      </Link>
    </main>
  );
}
