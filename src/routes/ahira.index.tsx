import { createFileRoute, Link, stripSearchParams } from "@tanstack/react-router";
import { useMemo, useState } from "react";
import { AhiraCard } from "@/components/ahira-card";
import { TopBar } from "@/components/top-bar";
import { ahiraMags } from "@/data/ahira";
import { norm } from "@/data/publications";
import { readYear } from "@/lib/archive";
import { pageMeta } from "@/lib/seo";

export const Route = createFileRoute("/ahira/")({
  validateSearch: (search: Record<string, unknown>) => ({
    q: typeof search.q === "string" ? search.q.slice(0, 80) : "",
    year: readYear(search.year),
  }),
  search: {
    middlewares: [stripSearchParams({ q: "", year: "" })],
  },
  head: () =>
    pageMeta({
      title: "Ahira · Diarios y revistas",
      description:
        "Revistas culturales argentinas de Ahira. Cada título tiene sus ejemplares y el texto para buscar una palabra.",
      path: "/ahira",
    }),
  component: AhiraCatalog,
});

function AhiraCatalog() {
  const search = Route.useSearch();
  const [q, setQ] = useState(search.q);
  const [year, setYear] = useState(search.year);
  const needle = norm(q.trim());
  const yearNum = /^(18|19|20)\d{2}$/.test(year) ? Number(year) : 0;

  const filtered = useMemo(() => {
    return ahiraMags.filter((mag) => {
      if (yearNum && (mag.to < yearNum || mag.from > yearNum)) return false;
      if (!needle) return true;
      return norm(`${mag.name} ${mag.years} ${mag.blurb}`).includes(needle);
    });
  }, [needle, yearNum]);

  return (
    <div className="min-h-screen">
      <TopBar />
      <main className="mx-auto max-w-6xl px-4 pb-16">
        <Link to="/" className="mt-4 inline-flex min-h-11 items-center text-sm text-muted">
          Volver al mostrador
        </Link>
        <p className="mt-4 text-xs tracking-widest text-stamp uppercase">
          Archivo Histórico de Revistas Argentinas
        </p>
        <h1 className="nameplate mt-2 text-5xl sm:text-7xl">Ahira</h1>
        <p className="mt-3 max-w-xl text-sm text-muted">
          {ahiraMags.length} revistas culturales, políticas y literarias. Cada ficha abre los
          ejemplares, el sumario y el PDF. El año deja las que se publicaban en esa fecha.
        </p>
        <form
          className="mt-6 grid gap-3 sm:grid-cols-[1fr_8rem_auto]"
          onSubmit={(event) => event.preventDefault()}
        >
          <label className="block">
            <span className="text-xs tracking-widest text-muted uppercase">Revista</span>
            <input
              value={q}
              onChange={(event) => setQ(event.target.value)}
              className="mt-1 h-12 w-full border border-ink bg-sheet px-3 text-base outline-none"
            />
          </label>
          <label className="block">
            <span className="text-xs tracking-widest text-muted uppercase">Año</span>
            <input
              value={year}
              inputMode="numeric"
              onChange={(event) => setYear(event.target.value.replace(/\D/g, "").slice(0, 4))}
              className="mt-1 h-12 w-full border border-ink bg-sheet px-3 text-base outline-none"
            />
          </label>
          <Link
            to="/buscar"
            search={{ q: q.trim(), year: readYear(year), until: "", page: 1, sort: "", pub: "ahira", item: "" }}
            className="inline-flex h-12 items-center justify-center self-end bg-ink px-4 text-sm text-paper"
          >
            Buscar
          </Link>
        </form>
        <p className="mt-4 text-sm text-muted">
          {filtered.length} {filtered.length === 1 ? "revista" : "revistas"}
          {yearNum ? ` en ${yearNum}` : ""}
        </p>
        {filtered.length === 0 ? (
          <p className="mt-6 text-sm text-muted">Ninguna revista de Ahira coincide.</p>
        ) : (
          <div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
            {filtered.map((mag) => (
              <AhiraCard key={mag.slug} mag={mag} year={readYear(year)} />
            ))}
          </div>
        )}
      </main>
    </div>
  );
}
