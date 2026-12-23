import { createFileRoute, Link } from "@tanstack/react-router";
import { useMemo, useState } from "react";
import { AmericaLeeCard } from "@/components/americalee-card";
import { TopBar } from "@/components/top-bar";
import { americaleeTitles } from "@/data/americalee";
import { norm } from "@/data/publications";
import { pageMeta } from "@/lib/seo";

export const Route = createFileRoute("/americalee/")({
  head: () =>
    pageMeta({
      title: "AméricaLee · Diarios y revistas",
      description:
        "Publicaciones argentinas digitalizadas por AméricaLee, el portal de revistas latinoamericanas del CeDInCI.",
      path: "/americalee",
    }),
  component: AmericaLeeCatalog,
});

function AmericaLeeCatalog() {
  const [q, setQ] = useState("");
  const filtered = useMemo(() => {
    const needle = norm(q.trim());
    if (needle.length < 2) return americaleeTitles;
    return americaleeTitles.filter((title) =>
      norm(`${title.titulo} ${title.subtitulo || ""} ${title.lugar || ""} ${title.anios} ${title.tipo || ""}`).includes(
        needle,
      ),
    );
  }, [q]);

  return (
    <div className="min-h-screen">
      <TopBar />
      <main className="mx-auto max-w-6xl px-4 pb-16">
        <Link to="/" className="mt-4 inline-flex min-h-11 items-center text-sm text-muted">
          Volver al mostrador
        </Link>
        <p className="mt-4 text-xs tracking-widest text-stamp uppercase">CeDInCI</p>
        <h1 className="nameplate mt-2 text-5xl sm:text-7xl">AméricaLee</h1>
        <p className="mt-3 max-w-xl text-sm text-muted">
          {americaleeTitles.length} publicaciones argentinas digitalizadas en AméricaLee. La palabra de acá filtra el
          listado. Para buscar dentro de los sumarios, usá el buscador del mostrador.
        </p>
        <label className="mt-6 block max-w-md">
          <span className="text-xs tracking-widest text-muted uppercase">Filtrar</span>
          <input
            value={q}
            onChange={(event) => setQ(event.target.value)}
            className="mt-1 h-12 w-full border border-ink bg-sheet px-3 text-base outline-none"
          />
        </label>
        <p className="mt-4 text-sm text-muted">
          {filtered.length} {filtered.length === 1 ? "publicación" : "publicaciones"}
        </p>
        {filtered.length === 0 ? (
          <p className="mt-6 text-sm text-muted">Ninguna publicación de AméricaLee coincide.</p>
        ) : (
          <div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
            {filtered.map((title) => (
              <AmericaLeeCard key={title.slug} title={title} />
            ))}
          </div>
        )}
      </main>
    </div>
  );
}
