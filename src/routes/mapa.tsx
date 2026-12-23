import { createFileRoute, Link } from "@tanstack/react-router";
import { useMemo, useState } from "react";
import { TopBar } from "@/components/top-bar";
import { mapOnly, pressMap, type PressEntry } from "@/data/prensa-mapa";
import { iaiTitles } from "@/data/iai";
import { norm } from "@/data/publications";
import { pageMeta } from "@/lib/seo";

export const Route = createFileRoute("/mapa")({
  head: () =>
    pageMeta({
      title: "Mapa de la prensa argentina digitalizada · Diarios y revistas",
      description:
        "Mapa de la prensa argentina digitalizada: fichas que no están en Archive.org ni en Ahira, con la biblioteca que las guarda. Fuente: CONICET.",
      path: "/mapa",
    }),
  component: PressMap,
});

function hereHref(here: string): { to: "/p/$slug"; slug: string } | { to: "/ahira/$slug"; slug: string } | null {
  if (here.startsWith("p:")) return { to: "/p/$slug", slug: here.slice(2) };
  if (here.startsWith("ahira:")) return { to: "/ahira/$slug", slug: here.slice(6) };
  return null;
}

function PressMap() {
  const [q, setQ] = useState("");
  const needle = norm(q.trim());

  const filtered = useMemo(() => {
    if (needle.length < 2) return pressMap;
    return pressMap.filter((item) =>
      norm(`${item.title} ${item.city} ${item.institution} ${item.years} ${item.note}`).includes(needle),
    );
  }, [needle]);

  return (
    <div className="min-h-screen">
      <TopBar />
      <main className="mx-auto max-w-6xl px-4 pb-16">
        <Link to="/" className="mt-4 inline-flex min-h-11 items-center text-sm text-muted">
          Volver al mostrador
        </Link>
        <p className="mt-4 text-xs tracking-widest text-stamp uppercase">Siglos XIX y XX</p>
        <h1 className="nameplate mt-2 text-4xl sm:text-6xl">Mapa de la prensa argentina digitalizada</h1>
        <p className="mt-3 max-w-xl text-sm text-muted">
          {mapOnly.length} publicaciones que no están en Archive.org ni en Ahira. El enlace abre la
          biblioteca que las digitalizó.
        </p>
        <p className="mt-3 max-w-xl text-sm">
          También,{" "}
          <Link to="/iai" className="underline">
            {iaiTitles.length} revistas del Instituto Ibero-Americano de Berlín
          </Link>
          .
        </p>
        <p className="mt-3 max-w-xl text-sm">
          Sacado del trabajo de Juan Buonuome y Gabriela Barolo en el CONICET,{" "}
          <a
            href="https://ri.conicet.gov.ar/handle/11336/298512"
            target="_blank"
            rel="noreferrer"
            className="underline"
          >
            Mapa de la prensa argentina digitalizada
          </a>
          .
        </p>
        <label className="mt-6 block max-w-xl">
          <span className="text-xs tracking-widest text-muted uppercase">Publicación</span>
          <input
            value={q}
            onChange={(event) => setQ(event.target.value)}
            className="mt-1 h-12 w-full border border-ink bg-sheet px-3 text-base outline-none"
          />
        </label>
        <p className="mt-4 text-sm text-muted">
          {filtered.length} {filtered.length === 1 ? "publicación" : "publicaciones"}
        </p>
        <ul className="mt-3 divide-y divide-rule border-y border-rule">
          {filtered.map((item) => (
            <PressRow key={`${item.title}|${item.url}`} item={item} />
          ))}
        </ul>
        {filtered.length === 0 ? (
          <p className="mt-6 text-sm text-muted">Ninguna publicación coincide con esa búsqueda.</p>
        ) : null}
        <p className="mt-8 max-w-xl text-xs text-muted">
          Fuente: Juan Buonuome y Gabriela Barolo,{" "}
          <a
            href="https://ri.conicet.gov.ar/handle/11336/298512"
            target="_blank"
            rel="noreferrer"
            className="underline"
          >
            Mapa de la prensa argentina digitalizada
          </a>
          , CONICET, actualización de agosto de 2026. Los archivos pueden cambiar el enlace o el acceso.
        </p>
      </main>
    </div>
  );
}

function PressRow({ item }: { item: PressEntry }) {
  const local = hereHref(item.here);
  return (
    <li className="py-4">
      <div className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1">
        <h2 className="nameplate text-2xl leading-tight">{item.title}</h2>
        <p className="text-sm text-muted">
          {[item.city, item.years].filter(Boolean).join(" · ")}
        </p>
      </div>
      <p className="mt-1 text-sm text-muted">
        {[item.institution, item.rhythm, item.digitized ? `Digitalizado: ${item.digitized}` : ""]
          .filter(Boolean)
          .join(" · ")}
      </p>
      {item.note ? <p className="mt-1 max-w-3xl text-sm text-muted">{item.note}</p> : null}
      <div className="mt-2 flex flex-wrap items-center gap-3 text-sm">
        {item.access ? <span className="border border-rule px-2 py-1 text-muted">{item.access}</span> : null}
        {item.ocr === "Sí" ? <span className="border border-rule px-2 py-1 text-muted">Con OCR</span> : null}
        <a href={item.url} target="_blank" rel="noreferrer" className="inline-flex min-h-11 items-center underline">
          Abrir el archivo
        </a>
        {local?.to === "/p/$slug" ? (
          <Link
            to="/p/$slug"
            params={{ slug: local.slug }}
            search={{ q: "", nota: "", year: "", page: 1, sort: "", item: "" }}
            className="inline-flex min-h-11 items-center underline"
          >
            Buscar acá
          </Link>
        ) : null}
        {local?.to === "/ahira/$slug" ? (
          <Link
            to="/ahira/$slug"
            params={{ slug: local.slug }}
            search={{ q: "", year: "", page: 1, item: "" }}
            className="inline-flex min-h-11 items-center underline"
          >
            Buscar acá
          </Link>
        ) : null}
      </div>
    </li>
  );
}
