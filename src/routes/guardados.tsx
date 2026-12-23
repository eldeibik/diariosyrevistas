import { createFileRoute, Link } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { Cover } from "@/components/cover";
import { TopBar } from "@/components/top-bar";
import { detailsUrl, formatIssueDate } from "@/lib/archive";
import { readSaved, toggleSaved, type SavedIssue } from "@/lib/saved";
import { pageMeta } from "@/lib/seo";

export const Route = createFileRoute("/guardados")({
  head: () =>
    pageMeta({
      title: "Guardados · Diarios y revistas",
      description: "Ejemplares que guardaste en este navegador. No hace falta una cuenta.",
      path: "/guardados",
    }),
  component: SavedPage,
});

function SavedPage() {
  const [items, setItems] = useState<SavedIssue[] | null>(null);

  useEffect(() => {
    setItems(readSaved());
  }, []);

  return (
    <div className="min-h-screen">
      <TopBar />
      <main className="mx-auto max-w-6xl px-4 pb-16">
        <Link to="/" className="mt-4 inline-flex min-h-11 items-center text-sm text-muted">
          Volver al mostrador
        </Link>
        <h1 className="nameplate mt-2 text-5xl">Guardados</h1>
        <p className="mt-3 max-w-xl text-sm text-muted">
          Quedan en este navegador. No hace falta una cuenta.
        </p>
        {items === null ? (
          <p className="mt-8 text-sm text-muted">Abriendo la pila…</p>
        ) : items.length === 0 ? (
          <p className="mt-8 text-sm text-muted">Todavía no guardaste ningún ejemplar.</p>
        ) : (
          <ul className="mt-6 grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
            {items.map((item) => (
              <li key={item.id} className="border border-ink/15 bg-sheet p-2">
                <a href={item.href || detailsUrl(item.id)} target="_blank" rel="noreferrer" className="block">
                  <div className="aspect-3/4 overflow-hidden border border-rule bg-paper">
                    <Cover
                      id={item.image ? "" : item.id}
                      src={item.image}
                      alt={item.title}
                      initial={item.pubName}
                      className="h-full w-full object-cover object-top"
                    />
                  </div>
                  <span className="nameplate mt-2 block text-lg leading-tight">
                    {formatIssueDate(undefined, item.title)}
                  </span>
                  <span className="mt-1 block text-xs text-muted">{item.pubName}</span>
                </a>
                {item.slug.startsWith("ahira:") ? (
                  <Link
                    to="/ahira/$slug"
                    params={{ slug: item.slug.slice("ahira:".length) }}
                    search={{ q: "", year: "", page: 1, item: item.id }}
                    className="mt-2 inline-flex min-h-11 items-center text-sm text-stamp"
                  >
                    Abrir la publicación
                  </Link>
                ) : item.slug ? (
                  <Link
                    to="/p/$slug"
                    params={{ slug: item.slug }}
                    search={{ q: "", nota: "", year: "", page: 1, sort: "", item: item.id }}
                    className="mt-2 inline-flex min-h-11 items-center text-sm text-stamp"
                  >
                    Abrir la publicación
                  </Link>
                ) : null}
                <button
                  type="button"
                  className="block min-h-11 text-sm text-muted"
                  onClick={() => setItems(toggleSaved(item))}
                >
                  Quitar
                </button>
              </li>
            ))}
          </ul>
        )}
      </main>
    </div>
  );
}
