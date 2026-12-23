import { createFileRoute, Link } from "@tanstack/react-router";
import { useMemo, useState } from "react";
import { IaiCard } from "@/components/iai-card";
import { TopBar } from "@/components/top-bar";
import { iaiDecades, iaiKind, iaiSpan, iaiTitles, type IaiKind } from "@/data/iai";
import { pageMeta } from "@/lib/seo";

const decades = iaiDecades();

export const Route = createFileRoute("/iai/")({
  head: () =>
    pageMeta({
      title: "Instituto Ibero-Americano de Berlín · Diarios y revistas",
      description:
        "Revistas argentinas digitalizadas por el Ibero-Amerikanisches Institut de Berlín: teatro, novela semanal y revistas.",
      path: "/iai",
    }),
  component: IaiCatalog,
});

function IaiCatalog() {
  const [kind, setKind] = useState<IaiKind | "">("");
  const [decade, setDecade] = useState(0);

  const filtered = useMemo(() => {
    return iaiTitles.filter((title) => {
      if (kind && iaiKind(title.tipo) !== kind) return false;
      if (!decade) return true;
      const span = iaiSpan(title.anios);
      if (!span) return false;
      return span.from <= decade + 9 && span.to >= decade;
    });
  }, [kind, decade]);

  return (
    <div className="min-h-screen">
      <TopBar />
      <main className="mx-auto max-w-6xl px-4 pb-16">
        <Link to="/" className="mt-4 inline-flex min-h-11 items-center text-sm text-muted">
          Volver al mostrador
        </Link>
        <p className="mt-4 text-xs tracking-widest text-stamp uppercase">Ibero-Amerikanisches Institut</p>
        <h1 className="nameplate mt-2 text-5xl sm:text-7xl">IAI</h1>
        <p className="mt-3 max-w-xl text-sm text-muted">
          {iaiTitles.length} revistas argentinas digitalizadas en Berlín. Si el título ya está en el sitio, la ficha
          abre esa página.
        </p>
        <div className="mt-6 flex flex-wrap gap-2">
          <FilterChip active={kind === ""} label="Todos los tipos" onClick={() => setKind("")} />
          <FilterChip
            active={kind === "teatro"}
            label="Teatro y novela semanal"
            onClick={() => setKind("teatro")}
          />
          <FilterChip active={kind === "revista"} label="Revista" onClick={() => setKind("revista")} />
        </div>
        <div className="mt-3 flex flex-wrap gap-2">
          <FilterChip active={decade === 0} label="Todas las décadas" onClick={() => setDecade(0)} />
          {decades.map((item) => (
            <FilterChip
              key={item}
              active={decade === item}
              label={String(item)}
              onClick={() => setDecade(item)}
            />
          ))}
        </div>
        <p className="mt-4 text-sm text-muted">
          {filtered.length} {filtered.length === 1 ? "revista" : "revistas"}
        </p>
        {filtered.length === 0 ? (
          <p className="mt-6 text-sm text-muted">Ninguna revista del IAI coincide.</p>
        ) : (
          <div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
            {filtered.map((title) => (
              <IaiCard key={title.slug} title={title} />
            ))}
          </div>
        )}
      </main>
    </div>
  );
}

function FilterChip({ active, label, onClick }: { active: boolean; label: string; onClick: () => void }) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={`min-h-11 border px-2 text-sm transition-transform duration-150 ease-out active:scale-[0.96] ${
        active ? "border-stamp bg-stamp/10 text-ink" : "border-rule text-muted"
      }`}
    >
      {label}
    </button>
  );
}
