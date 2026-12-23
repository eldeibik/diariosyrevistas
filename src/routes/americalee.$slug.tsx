import { createFileRoute, Link, notFound, stripSearchParams, useNavigate } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { Cover } from "@/components/cover";
import { TopBar } from "@/components/top-bar";
import { aleCountLabel, aleFecha, getAmericalee } from "@/data/americalee";
import { buscarAmericalee, type AleLine } from "@/lib/americalee.functions";
import { pageMeta } from "@/lib/seo";

export const Route = createFileRoute("/americalee/$slug")({
  validateSearch: (search: Record<string, unknown>) => ({
    q: typeof search.q === "string" ? search.q.slice(0, 80) : "",
  }),
  search: {
    middlewares: [stripSearchParams({ q: "" })],
  },
  beforeLoad: ({ params }) => {
    if (!getAmericalee(params.slug)) throw notFound();
  },
  head: ({ params }) => {
    const title = getAmericalee(params.slug);
    if (!title) return { meta: [{ title: "AméricaLee" }] };
    const sub = title.subtitulo ? `${title.subtitulo}. ` : "";
    const place = title.lugar ? `${title.lugar}. ` : "";
    return pageMeta({
      title: `${title.titulo} · AméricaLee`,
      description: `${title.titulo}. ${sub}${place}${title.anios}. ${aleCountLabel(title.numeros)} en AméricaLee (CeDInCI).`,
      path: `/americalee/${title.slug}`,
      image: title.portada || undefined,
    });
  },
  notFoundComponent: Missing,
  component: AmericaLeePage,
});

function AmericaLeePage() {
  const title = getAmericalee(Route.useParams().slug);
  const search = Route.useSearch();
  const navigate = useNavigate({ from: Route.fullPath });
  if (!title) return <Missing />;
  const indices = title.indice_pdf?.filter(Boolean) ?? [];

  return (
    <div className="min-h-screen">
      <TopBar />
      <main className="mx-auto max-w-6xl px-4 pb-16">
        <Link to="/americalee" className="mt-4 inline-flex min-h-11 items-center text-sm text-muted">
          AméricaLee
        </Link>
        <p className="mt-4 text-xs tracking-widest text-stamp uppercase">{title.lugar || "CeDInCI"}</p>
        <h1 className="nameplate mt-2 text-5xl text-balance sm:text-7xl">{title.titulo}</h1>
        {title.subtitulo ? <p className="mt-3 max-w-xl text-muted">{title.subtitulo}</p> : null}
        <p className="mt-3 text-sm text-muted">
          {title.anios || "Sin fecha"} · {aleCountLabel(title.numeros)}
        </p>
        {title.cobertura ? <p className="mt-1 max-w-xl text-sm text-muted">{title.cobertura}</p> : null}
        {title.tipo ? <p className="mt-1 text-sm text-muted">{title.tipo}</p> : null}
        <div className="mt-6 flex flex-col gap-6 sm:flex-row sm:items-start">
          <div className="aspect-3/4 w-40 shrink-0 overflow-hidden border border-rule bg-paper sm:w-52">
            <Cover
              id=""
              src={title.portada || ""}
              alt={`Tapa de ${title.titulo}`}
              initial={title.titulo}
              className="h-full w-full object-cover object-top"
            />
          </div>
          <div className="flex min-w-0 flex-1 flex-col items-start gap-3">
            <a
              href={title.url}
              target="_blank"
              rel="noreferrer"
              className="inline-flex min-h-11 items-center bg-ink px-4 text-sm text-paper"
            >
              Ver en AméricaLee
            </a>
            {indices.map((href) => (
              <a key={href} href={href} target="_blank" rel="noreferrer" className="inline-flex min-h-11 items-center text-sm underline">
                PDF del índice
              </a>
            ))}
          </div>
        </div>
        <form
          key={search.q}
          className="mt-8 flex flex-col gap-3 sm:flex-row sm:items-end"
          onSubmit={(event) => {
            event.preventDefault();
            const data = new FormData(event.currentTarget);
            void navigate({ search: { q: String(data.get("q") || "").trim().slice(0, 80) } });
          }}
        >
          <label className="block min-w-0 flex-1">
            <span className="text-xs tracking-widest text-muted uppercase">Palabra en el sumario</span>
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
        <Sumario q={search.q} slug={title.slug} />
        <h2 className="nameplate mt-10 text-2xl">Números</h2>
        <ul className="mt-3 flex flex-col gap-3">
          {title.ejemplares.map((issue) => (
            <li key={issue.url} className="border border-ink/15 bg-sheet px-3 py-3">
              <p className="text-sm">{issue.titulo}</p>
              <p className="text-sm text-muted">{aleFecha(issue.fecha)}</p>
              <p className="mt-1 flex flex-wrap gap-x-4">
                <a href={issue.pdf} target="_blank" rel="noreferrer" className="inline-flex min-h-11 items-center text-sm underline">
                  PDF
                </a>
                <a href={issue.url} target="_blank" rel="noreferrer" className="inline-flex min-h-11 items-center text-sm underline">
                  Ficha original
                </a>
              </p>
            </li>
          ))}
        </ul>
      </main>
    </div>
  );
}

function Sumario({ q, slug }: { q: string; slug: string }) {
  const [lines, setLines] = useState<AleLine[] | null>(null);
  useEffect(() => {
    if (q.trim().length < 2) {
      setLines(null);
      return;
    }
    let live = true;
    setLines(null);
    buscarAmericalee({ data: { q, slug } })
      .then((found) => {
        if (live) setLines(found);
      })
      .catch(() => {
        if (live) setLines([]);
      });
    return () => {
      live = false;
    };
  }, [q, slug]);
  if (q.trim().length < 2) return null;
  return (
    <section className="mt-6">
      <p className="text-xs tracking-widest text-muted uppercase">
        En el sumario
        <span className="ml-2 tracking-normal normal-case">
          {lines ? `${lines.length} ${lines.length === 1 ? "coincidencia" : "coincidencias"}` : "Buscando…"}
        </span>
      </p>
      {lines?.length ? (
        <ul className="mt-3 flex flex-col gap-2">
          {lines.map((hit, index) => (
            <li key={`${index}:${hit.line}`} className="text-sm">
              {hit.line}
            </li>
          ))}
        </ul>
      ) : null}
    </section>
  );
}

function Missing() {
  return (
    <main className="mx-auto flex min-h-screen max-w-xl flex-col justify-center gap-4 px-6">
      <h1 className="nameplate text-4xl">Esa publicación no está</h1>
      <Link to="/americalee" className="text-sm underline">
        Volver a AméricaLee
      </Link>
    </main>
  );
}
