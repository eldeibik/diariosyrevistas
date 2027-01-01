import { createFileRoute, Link, redirect, useNavigate } from "@tanstack/react-router";
import { useMemo, useState, type ReactNode } from "react";
import { AhiraCard } from "@/components/ahira-card";
import { AmericaLeeCard } from "@/components/americalee-card";
import { IaiCard } from "@/components/iai-card";
import { MapCard } from "@/components/map-card";
import { PubCard } from "@/components/pub-card";

/** Covers in the first row or two load eagerly; the rest stay lazy. */
const ABOVE_FOLD = 6;
import { TopBar } from "@/components/top-bar";
import { ahiraMags } from "@/data/ahira";
import { americaleeTitles } from "@/data/americalee";
import { iaiTitles } from "@/data/iai";
import { catalogChoices } from "@/data/catalog";
import { mapOnly } from "@/data/prensa-mapa";
import {
  editionSum,
  formatCount,
  norm,
  publications,
  tagFilters,
  type Tag,
} from "@/data/publications";
import { claveMapa, temaDe, temas, type TemaId } from "@/data/temas";
import { pageMeta } from "@/lib/seo";
import { readYear, type ResultOrder } from "@/lib/archive";

type Shelf = "todos" | Tag | "ahira" | "mapa" | "iai" | "americalee";

export const Route = createFileRoute("/")({
  beforeLoad: ({ search }) => {
    const raw = (search as { q?: unknown }).q;
    const q = typeof raw === "string" ? raw.replace(/\s+/g, " ").trim().slice(0, 80) : "";
    if (!q) return;
    throw redirect({
      to: "/buscar",
      search: { q, year: "", until: "", page: 1, sort: "", pub: "", item: "" },
    });
  },
  head: () =>
    pageMeta({
      title: "Diarios y revistas",
      description:
        "Hemeroteca argentina: diarios y revistas de Internet Archive, Ahira, el IAI y AméricaLee, para buscar una tapa o una palabra.",
      path: "/",
    }),
  component: Home,
});

function Home() {
  const navigate = useNavigate();
  const [q, setQ] = useState("");
  const [year, setYear] = useState("");
  const [until, setUntil] = useState("");
  const [pub, setPub] = useState("");
  const [sort, setSort] = useState<ResultOrder>("");
  const [shelf, setShelf] = useState<Shelf>("todos");
  const [tema, setTema] = useState<TemaId | "todas">("todas");
  const query = q.trim();

  const filtered = useMemo(() => {
    const needle = norm(query);
    return publications.filter((item) => {
      if (shelf === "ahira" || shelf === "mapa" || shelf === "iai" || shelf === "americalee") return false;
      if (shelf !== "todos" && !item.tags.includes(shelf)) return false;
      if (needle.length < 2) return true;
      const hay = norm(
        [item.name, item.masthead, item.city, item.blurb, item.years, item.rhythm, ...item.aka].join(" "),
      );
      return hay.includes(needle);
    });
  }, [query, shelf]);

  const ahiraFiltered = useMemo(() => {
    if (shelf !== "todos" && shelf !== "ahira") return [];
    const needle = norm(query);
    if (needle.length < 2) return ahiraMags;
    return ahiraMags.filter((mag) => norm(`${mag.name} ${mag.years} ${mag.blurb}`).includes(needle));
  }, [query, shelf]);

  const iaiFiltered = useMemo(() => {
    if (shelf !== "todos" && shelf !== "iai") return [];
    const needle = norm(query);
    if (needle.length < 2) return iaiTitles;
    return iaiTitles.filter((title) =>
      norm(`${title.titulo} ${title.subtitulo || ""} ${title.lugar || ""} ${title.anios}`).includes(needle),
    );
  }, [query, shelf]);

  const aleFiltered = useMemo(() => {
    if (shelf !== "todos" && shelf !== "americalee") return [];
    const needle = norm(query);
    if (needle.length < 2) return americaleeTitles;
    return americaleeTitles.filter((title) =>
      norm(`${title.titulo} ${title.subtitulo || ""} ${title.lugar || ""} ${title.anios} ${title.tipo || ""}`).includes(
        needle,
      ),
    );
  }, [query, shelf]);

  const mapFiltered = useMemo(() => {
    if (shelf !== "todos" && shelf !== "mapa") return [];
    const needle = norm(query);
    if (needle.length < 2) return mapOnly;
    return mapOnly.filter((item) =>
      norm(`${item.title} ${item.city} ${item.institution} ${item.years} ${item.note}`).includes(needle),
    );
  }, [query, shelf]);


  const entries = useMemo(() => {
    const list: { key: string; name: string; tema: TemaId; node: (priority: boolean) => ReactNode }[] = [];
    for (const item of filtered) {
      const key = `p:${item.slug}`;
      list.push({
        key,
        name: item.name,
        tema: temaDe(key),
        node: (priority) => <PubCard pub={item} compact priority={priority} />,
      });
    }
    for (const mag of ahiraFiltered) {
      const key = `ahira:${mag.slug}`;
      list.push({
        key,
        name: mag.name,
        tema: temaDe(key),
        node: () => <AhiraCard mag={mag} compact />,
      });
    }
    for (const title of iaiFiltered) {
      const key = `iai:${title.slug}`;
      list.push({
        key,
        name: title.titulo,
        tema: temaDe(key),
        node: () => <IaiCard title={title} compact />,
      });
    }
    for (const title of aleFiltered) {
      const key = `americalee:${title.slug}`;
      list.push({
        key,
        name: title.titulo,
        tema: temaDe(key),
        node: () => <AmericaLeeCard title={title} compact />,
      });
    }
    for (const item of mapFiltered) {
      const key = claveMapa(item);
      list.push({
        key,
        name: item.title,
        tema: temaDe(key),
        node: () => <MapCard item={item} />,
      });
    }
    return list;
  }, [filtered, ahiraFiltered, iaiFiltered, aleFiltered, mapFiltered]);

  const temaCounts = useMemo(() => {
    const counts = new Map<TemaId, number>();
    for (const entry of entries) counts.set(entry.tema, (counts.get(entry.tema) ?? 0) + 1);
    return counts;
  }, [entries]);

  const groups = useMemo(() => {
    return temas
      .filter((item) => tema === "todas" || item.id === tema)
      .map((item) => ({
        ...item,
        items: entries
          .filter((entry) => entry.tema === item.id)
          .sort((a, b) => a.name.localeCompare(b.name, "es")),
      }))
      .filter((item) => item.items.length > 0);
  }, [entries, tema]);

  return (
    <div className="min-h-screen">
      <TopBar />
      <main className="mx-auto max-w-6xl px-4 pb-12">
        <div className="py-4">
          <p className="text-xs tracking-widest text-stamp uppercase">Hemeroteca argentina</p>
          <h1 className="nameplate mt-1 text-4xl sm:text-5xl">El archivo de diarios y revistas</h1>
          <p className="mt-2 text-sm text-muted">
            {publications.length} en Archive.org · {formatCount(editionSum())} ediciones · {ahiraMags.length}{" "}
            de Ahira ·{" "}
            <Link to="/iai" className="underline">
              {iaiTitles.length} del IAI
            </Link>
            {" · "}
            <Link to="/americalee" className="underline">
              {americaleeTitles.length} de AméricaLee
            </Link>
          </p>
          <p className="mt-2 text-sm">
            <Link to="/mapa" className="underline">
              Mapa de la prensa argentina digitalizada
            </Link>
            <span className="text-muted"> · {mapOnly.length} que no están en Archive.org ni en Ahira. </span>
            <a
              href="https://ri.conicet.gov.ar/handle/11336/298512"
              target="_blank"
              rel="noreferrer"
              className="underline"
            >
              Sale de este trabajo del CONICET
            </a>
            .
          </p>
        </div>

        <form
          method="get"
          action="/buscar"
          className="border border-ink bg-sheet p-3"
          onSubmit={(event) => {
            event.preventDefault();
            const text = query;
            const typedYear = readYear(year);
            const typedUntil = readYear(until);
            const onlyYear = /^(18|19|20)\d{2}$/.test(text);
            const yearValue = typedYear || (onlyYear ? text : "");
            const qText = yearValue && text === yearValue ? "" : text;
            if (qText.length < 2 && !yearValue && !typedUntil && !pub) return;
            if (pub.startsWith("iai:")) {
              void navigate({
                to: "/iai/$slug",
                params: { slug: pub.slice("iai:".length) },
                search: { q: qText.length >= 2 ? qText : "" },
              });
              return;
            }
            if (pub.startsWith("americalee:")) {
              void navigate({
                to: "/americalee/$slug",
                params: { slug: pub.slice("americalee:".length) },
                search: { q: qText.length >= 2 ? qText : "" },
              });
              return;
            }
            if (pub.startsWith("ahira:") && qText.length >= 2) {
              void navigate({
                to: "/ahira/$slug",
                params: { slug: pub.slice("ahira:".length) },
                search: { q: qText, year: yearValue, page: 1, item: "" },
              });
              return;
            }
            if (pub && qText.length >= 2) {
              void navigate({
                to: "/p/$slug",
                params: { slug: pub },
                search: { q: "", nota: qText, year: yearValue, page: 1, sort: "", item: "" },
              });
              return;
            }
            void navigate({
              to: "/buscar",
              search: {
                q: qText.length >= 2 ? qText : "",
                year: yearValue,
                until: typedUntil,
                page: 1,
                sort,
                pub,
                item: "",
              },
            });
          }}
        >
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-[minmax(0,1fr)_6.5rem_6.5rem_auto]">
            <label className="col-span-2 block sm:col-span-1">
              <span className="text-xs tracking-widest text-muted uppercase">Palabra</span>
              <input
                name="q"
                value={q}
                onChange={(event) => setQ(event.target.value)}
                className="mt-1 h-12 w-full border border-ink bg-paper px-3 text-base outline-none"
              />
            </label>
            <label className="block">
              <span className="text-xs tracking-widest text-muted uppercase">Desde</span>
              <input
                name="year"
                value={year}
                inputMode="numeric"
                onChange={(event) => setYear(event.target.value.replace(/\D/g, "").slice(0, 4))}
                className="mt-1 h-12 w-full border border-ink bg-paper px-3 text-base outline-none"
              />
            </label>
            <label className="block">
              <span className="text-xs tracking-widest text-muted uppercase">Hasta</span>
              <input
                name="until"
                value={until}
                inputMode="numeric"
                onChange={(event) => setUntil(event.target.value.replace(/\D/g, "").slice(0, 4))}
                className="mt-1 h-12 w-full border border-ink bg-paper px-3 text-base outline-none"
              />
            </label>
            <button
              type="submit"
              className="col-span-2 h-12 bg-ink px-4 text-sm text-paper transition-transform duration-150 ease-out active:scale-[0.96] sm:col-span-1 sm:self-end"
            >
              Buscar
            </button>
          </div>
          <div className="mt-3 grid gap-3 sm:grid-cols-2">
            <label className="block min-w-0">
              <span className="text-xs tracking-widest text-muted uppercase">Publicación</span>
              <select
                name="pub"
                value={pub}
                onChange={(event) => setPub(event.target.value)}
                className="mt-1 h-12 w-full border border-ink bg-paper px-3 text-base outline-none"
              >
                <option value="">Todas</option>
                {catalogChoices().map((item) => (
                  <option key={item.id} value={item.id}>
                    {item.name}
                  </option>
                ))}
              </select>
            </label>
            <label className="block">
              <span className="text-xs tracking-widest text-muted uppercase">Orden</span>
              <select
                value={sort || "newest"}
                onChange={(event) => {
                  const value = event.target.value;
                  setSort(value === "newest" ? "" : (value as ResultOrder));
                }}
                className="mt-1 h-12 w-full border border-ink bg-paper px-3 text-base outline-none"
              >
                <option value="newest">Fecha, más nuevos</option>
                <option value="oldest">Fecha, más viejos</option>
                <option value="type">Tipo de publicación</option>
              </select>
            </label>
          </div>
          <div className="mt-3 flex flex-wrap gap-2">
            {tagFilters.map((item) => (
              <FilterChip
                key={item.id}
                active={shelf === item.id}
                label={item.label}
                onClick={() => setShelf(item.id)}
              />
            ))}
            <FilterChip active={shelf === "ahira"} label="Ahira" onClick={() => setShelf("ahira")} />
            <FilterChip active={shelf === "iai"} label="IAI" onClick={() => setShelf("iai")} />
            <FilterChip active={shelf === "americalee"} label="AméricaLee" onClick={() => setShelf("americalee")} />
            <FilterChip active={shelf === "mapa"} label="Mapa" onClick={() => setShelf("mapa")} />
          </div>
          <div className="mt-3 border-t border-rule pt-3">
            <p className="text-xs tracking-widest text-muted uppercase">Temas</p>
            <div className="mt-2 flex flex-wrap gap-2">
              <FilterChip
                active={tema === "todas"}
                label={`Todas (${entries.length})`}
                onClick={() => setTema("todas")}
              />
              {temas.map((item) => {
                const count = temaCounts.get(item.id) ?? 0;
                if (!count && tema !== item.id) return null;
                return (
                  <FilterChip
                    key={item.id}
                    active={tema === item.id}
                    label={`${item.label} (${count})`}
                    onClick={() => setTema(item.id)}
                  />
                );
              })}
            </div>
          </div>
        </form>

        {groups.length === 0 ? (
          <div className="mt-6 border border-rule bg-sheet px-4 py-6">
            <p className="nameplate text-2xl">No está en el mostrador.</p>
            <p className="mt-2 max-w-lg text-sm text-muted">
              Ninguna cabecera coincide
              {query ? ` con «${query}»` : ""}. Clarín, Para Ti y varias revistas casi no fueron
              subidas a Archive.org.
            </p>
          </div>
        ) : (
          groups.map((group, groupIndex) => (
            <section key={group.id} id={`tema-${group.id}`} className="mt-6 scroll-mt-4">
              <div className="mb-2 flex items-baseline justify-between gap-3">
                <h2 className="nameplate text-xl">{group.label}</h2>
                <p className="text-sm text-muted">
                  {group.items.length} {group.items.length === 1 ? "publicación" : "publicaciones"}
                </p>
              </div>
              <div className="grid grid-cols-3 gap-2 sm:grid-cols-4 lg:grid-cols-6">
                {group.items.map((item, itemIndex) => (
                  <div key={item.key} className="min-w-0">
                    {item.node(groupIndex === 0 && itemIndex < ABOVE_FOLD)}
                  </div>
                ))}
              </div>
            </section>
          ))
        )}
      </main>
    </div>
  );
}

function FilterChip({
  active,
  label,
  onClick,
}: {
  active: boolean;
  label: string;
  onClick: () => void;
}) {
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