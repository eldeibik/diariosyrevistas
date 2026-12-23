import { createFileRoute, Link, stripSearchParams, useNavigate } from "@tanstack/react-router";
import { useEffect, useMemo, useState } from "react";
import { AhiraCard } from "@/components/ahira-card";
import { AmericaLeeCard } from "@/components/americalee-card";
import { IaiCard } from "@/components/iai-card";
import { IssueBrowser } from "@/components/issue-browser";
import { useWordSource, WordSource } from "@/components/word-source";
import { PubCard } from "@/components/pub-card";
import { raceIaiSearch } from "@/components/iai-hits";
import { TopBar } from "@/components/top-bar";
import { ahiraMags, getAhiraMag } from "@/data/ahira";
import { getAmericalee, americaleeTitles } from "@/data/americalee";
import { catalogChoices } from "@/data/catalog";
import { getIai, iaiTitles } from "@/data/iai";
import { formatCount, getPublication, norm, publications } from "@/data/publications";
import { searchKiosk } from "@/lib/kiosk.functions";
import { buscarAhira } from "@/lib/ahira.functions";
import { buscarAmericalee, type AleLine } from "@/lib/americalee.functions";
import { buscarDiarios, buscarRevistasArchive } from "@/lib/press.functions";
import { compareByOrder, readOrder, readPage, readYear, type Issue, type IssueResult, type PubFacet, type ResultOrder } from "@/lib/archive";
import { slicePage } from "@/lib/sorted-fts";
import { pageMeta } from "@/lib/seo";
import type { IaiHit } from "@/lib/iai-search";
import { savedNote } from "@/lib/source-cache";
import type { SourceResult } from "@/lib/source-search";

type FindSearch = {
  q: string;
  year: string;
  until: string;
  page: number;
  sort: ResultOrder;
  pub: string;
  item: string;
};

function wordHref(issue: Issue, q: string, year: string): string | null {
  if (issue.href && /^https?:\/\//i.test(issue.href)) return issue.href;
  if (q.trim().length < 2) return null;
  const slug = issue.pubSlug || "";
  if (slug.startsWith("ahira:")) {
    const params = new URLSearchParams({ q, page: "1", item: issue.id });
    if (year) params.set("year", year);
    return `/ahira/${slug.slice("ahira:".length)}?${params}`;
  }
  if (slug.startsWith("americalee:")) {
    const params = new URLSearchParams();
    if (q.trim().length >= 2) params.set("q", q.trim());
    const query = params.toString();
    return `/americalee/${slug.slice("americalee:".length)}${query ? `?${query}` : ""}`;
  }
  if (!slug || !getPublication(slug)) return null;
  const params = new URLSearchParams({ nota: q, page: "1", item: issue.id });
  if (year) params.set("year", year);
  return `/p/${slug}?${params}`;
}

function iaiAsIssue(item: IaiHit): Issue | null {
  if (item.slug === "cinegraf" || norm(item.magazine) === "cinegraf") return null;
  const magazine = item.magazine && item.magazine !== "IAI" ? item.magazine : "";
  const article = item.article.trim();
  const issueLine = item.issue.trim();
  const title = article || issueLine || magazine;
  if (!title || !item.link) return null;
  const year = /(18|19|20)\d{2}/.exec(issueLine)?.[0];
  const pageNum = Number(item.page);
  const detail = [issueLine && issueLine !== title ? issueLine : "", item.author.trim()].filter(Boolean).join(" · ");
  return {
    id: `iai:${item.link}`,
    title,
    date: year,
    collections: [],
    excerpt: detail || undefined,
    page: Number.isFinite(pageNum) && pageNum > 0 ? pageNum : undefined,
    image: item.image || undefined,
    href: item.link,
    pubName: magazine && magazine !== title ? magazine : undefined,
    pubSlug: item.slug ? `iai:${item.slug}` : undefined,
  };
}

function aleAsIssue(item: AleLine, index: number): Issue {
  const title = getAmericalee(item.slug);
  return {
    id: `americalee:${item.slug}:${index}`,
    title: item.line,
    collections: [],
    image: title?.portada || undefined,
    href: `/americalee/${item.slug}`,
    pubName: item.magazine,
    pubSlug: `americalee:${item.slug}`,
  };
}

function readPub(value: unknown): string {
  if (typeof value !== "string") return "";
  const raw = value.trim().slice(0, 160);
  if (raw === "archivo" || raw === "ahira") return "";
  if (raw.startsWith("ahira:")) {
    const slug = raw.slice("ahira:".length);
    return getAhiraMag(slug) ? `ahira:${slug}` : "";
  }
  if (raw.startsWith("iai:")) {
    const slug = raw.slice("iai:".length);
    return getIai(slug) ? `iai:${slug}` : "";
  }
  if (raw.startsWith("americalee:")) {
    const slug = raw.slice("americalee:".length);
    return getAmericalee(slug) ? `americalee:${slug}` : "";
  }
  return getPublication(raw) ? raw : "";
}

export const Route = createFileRoute("/buscar")({
  validateSearch: (search: Record<string, unknown>): FindSearch => ({
    q: typeof search.q === "string" ? search.q.slice(0, 80) : "",
    year: readYear(search.year),
    until: readYear(search.until),
    page: readPage(search.page),
    sort: readOrder(search.sort),
    pub: readPub(search.pub),
    item: typeof search.item === "string" ? search.item.slice(0, 240) : "",
  }),
  search: {
    middlewares: [stripSearchParams({ q: "", year: "", until: "", page: 1, sort: "", pub: "", item: "" })],
  },
  head: () =>
    pageMeta({
      title: "Buscar · Diarios y revistas",
      description:
        "Buscar una palabra en diarios de Archive.org, revistas de Ahira, el Ibero-Amerikanisches Institut y AméricaLee.",
      path: "/buscar",
    }),
  errorComponent: SearchFailed,
  component: SearchPage,
});

function SearchPage() {
  const search = Route.useSearch();
  const navigate = useNavigate({ from: Route.fullPath });
  const notes = search.q.trim().length >= 2;
  const named = useMemo(() => {
    const needle = norm(search.q.trim());
    if (needle.length < 2) return { pubs: [], ahira: [], iai: [] as typeof iaiTitles, ale: [] as typeof americaleeTitles };
    return {
      pubs: publications.filter((pub) =>
        norm([pub.name, pub.masthead, pub.city, ...pub.aka].join(" ")).includes(needle),
      ),
      ahira: ahiraMags.filter((mag) => norm(`${mag.name} ${mag.years}`).includes(needle)),
      iai: iaiTitles.filter((title) => norm(`${title.titulo} ${title.subtitulo || ""}`).includes(needle)),
      ale: americaleeTitles.filter((title) => norm(`${title.titulo} ${title.subtitulo || ""}`).includes(needle)),
    };
  }, [search.q]);
  const idle = !notes && !search.year && !search.until && !search.pub;
  const choices = useMemo(() => catalogChoices(), []);
  const chosenPub =
    search.pub &&
    !search.pub.startsWith("ahira:") &&
    !search.pub.startsWith("iai:") &&
    !search.pub.startsWith("americalee:")
      ? getPublication(search.pub)
      : undefined;
  const chosen = search.pub.startsWith("ahira:")
    ? getAhiraMag(search.pub.slice("ahira:".length))?.name
    : search.pub.startsWith("iai:")
      ? getIai(search.pub.slice("iai:".length))?.titulo
      : search.pub.startsWith("americalee:")
        ? getAmericalee(search.pub.slice("americalee:".length))?.titulo
        : chosenPub?.name;
  const wantDiarios = notes && (!search.pub || !!chosenPub?.tags.includes("diarios"));
  const wantRevistas = notes && (!search.pub || (!!chosenPub && !chosenPub.tags.includes("diarios")));
  const wantAhira = notes && (!search.pub || search.pub.startsWith("ahira:"));
  const wantIai = notes && (!search.pub || search.pub.startsWith("iai:"));
  const wantAmericalee = notes && (!search.pub || search.pub.startsWith("americalee:"));
  const queryKey = `${search.q}|${search.year}|${search.until}|${search.pub}|${search.sort}|${search.page}`;
  const pressInput = { q: search.q, year: search.year, until: search.until, page: search.page, sort: search.sort };
  const diarios = useWordSource("diarios", queryKey, wantDiarios, (fresh) =>
    callSource(() =>
      buscarDiarios({
        data: { ...pressInput, scope: chosenPub?.tags.includes("diarios") ? chosenPub.slug : "", fresh },
      }),
    ),
  );
  const revistas = useWordSource("revistas", queryKey, wantRevistas, (fresh) =>
    callSource(() =>
      buscarRevistasArchive({
        data: {
          ...pressInput,
          scope: chosenPub && !chosenPub.tags.includes("diarios") ? chosenPub.slug : "",
          fresh,
        },
      }),
    ),
  );
  const ahira = useWordSource("ahira", queryKey, wantAhira, (fresh) =>
    callSource(() =>
      buscarAhira({
        data: {
          ...pressInput,
          slug: search.pub.startsWith("ahira:") ? search.pub.slice("ahira:".length) : "",
          fresh,
        },
      }),
    ),
  );
  const iaiPi = search.pub.startsWith("iai:") ? (getIai(search.pub.slice("iai:".length))?.pi ?? "") : "";
  const iai = useWordSource("iai", queryKey, wantIai, async () => {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 6000);
    try {
      const hits = await raceIaiSearch(search.q, iaiPi, controller.signal);
      const items = hits
        .map(iaiAsIssue)
        .filter((item): item is Issue => item !== null)
        .filter((item) => yearOk(item.date, search.year, search.until));
      const ordered =
        search.sort === "oldest" || search.sort === "newest" || search.sort === "type"
          ? [...items].sort(compareByOrder(search.sort))
          : items;
      const slice = slicePage(ordered, search.page);
      return {
        ok: true,
        at: Date.now(),
        total: ordered.length,
        page: slice.page,
        pages: slice.pages,
        items: slice.items,
        facets: [],
      };
    } catch {
      return { ok: false };
    } finally {
      clearTimeout(timer);
    }
  });
  const aleSlug = search.pub.startsWith("americalee:") ? search.pub.slice("americalee:".length) : "";
  const americalee = useWordSource("americalee", queryKey, wantAmericalee, async () => {
    try {
      const lines = await buscarAmericalee({ data: { q: search.q, slug: aleSlug } });
      const items = lines
        .map((line, index) => aleAsIssue(line, index))
        .filter((item) => yearOk(item.date, search.year, search.until));
      const ordered =
        search.sort === "oldest" || search.sort === "newest" || search.sort === "type"
          ? [...items].sort(compareByOrder(search.sort))
          : items;
      const slice = slicePage(ordered, search.page);
      return {
        ok: true,
        at: Date.now(),
        total: ordered.length,
        page: slice.page,
        pages: slice.pages,
        items: slice.items,
        facets: [],
      };
    } catch {
      return { ok: false };
    }
  });
  const [browse, setBrowse] = useState<IssueResult | null>(null);
  const [browseState, setBrowseState] = useState<"idle" | "loading" | "ready">("idle");
  useEffect(() => {
    if (notes || idle) {
      setBrowse(null);
      setBrowseState("idle");
      return;
    }
    let live = true;
    setBrowseState("loading");
    searchKiosk({
      data: {
        q: "",
        year: search.year,
        until: search.until,
        page: search.page,
        sort: search.sort,
        pub: search.pub,
      },
    })
      .then((data) => {
        if (!live) return;
        setBrowse(stripIndexNotice(data.result));
        setBrowseState("ready");
      })
      .catch(() => {
        if (!live) return;
        setBrowse({ ok: false, message: "No se pudo buscar." });
        setBrowseState("ready");
      });
    return () => {
      live = false;
    };
  }, [notes, idle, search.year, search.until, search.page, search.sort, search.pub]);

  const facets = useMemo(() => {
    const merged = new Map<string, PubFacet>();
    for (const facet of [...(diarios.result?.facets ?? []), ...(revistas.result?.facets ?? []), ...(ahira.result?.facets ?? [])]) {
      const current = merged.get(facet.id);
      if (current) current.count += facet.count;
      else merged.set(facet.id, { ...facet });
    }
    return [...merged.values()].sort((a, b) => b.count - a.count || a.name.localeCompare(b.name, "es"));
  }, [diarios.result, revistas.result, ahira.result]);
  const iaiFacets = useMemo(
    () => iaiChips(hitsFromIssues(iai.result?.items ?? []), facets),
    [iai.result, facets],
  );
  const aleFacets = useMemo(
    () => aleChips(americalee.result?.items ?? [], facets),
    [americalee.result, facets],
  );
  const aside = [diarios.result?.aside, revistas.result?.aside].filter(Boolean).join(" ");
  const archiveDown =
    wantDiarios &&
    wantRevistas &&
    diarios.phase !== "loading" &&
    revistas.phase !== "loading" &&
    (diarios.phase === "fail" || !!diarios.result?.stale) &&
    (revistas.phase === "fail" || !!revistas.result?.stale);

  const go = (patch: Partial<FindSearch>) => {
    void navigate({ search: (prev) => ({ ...prev, page: 1, item: "", ...patch }) });
  };

  const openHit = (id: string) => {
    if (id.startsWith("iai:")) return;
    if (id.startsWith("americalee:")) {
      const issue = (americalee.result?.items ?? []).find((item) => item.id === id);
      const slug = (issue?.pubSlug || "").slice("americalee:".length);
      if (slug) {
        void navigate({
          to: "/americalee/$slug",
          params: { slug },
          search: { q: search.q },
        });
      }
      return;
    }
    const pools = [diarios.result?.items ?? [], revistas.result?.items ?? [], ahira.result?.items ?? []];
    const issue = pools.flat().find((item) => item.id === id);
    const slug = issue?.pubSlug || "";
    if (slug.startsWith("ahira:")) {
      void navigate({
        to: "/ahira/$slug",
        params: { slug: slug.slice("ahira:".length) },
        search: { q: search.q, year: search.year, page: 1, item: id },
      });
      return;
    }
    if (slug && getPublication(slug)) {
      void navigate({
        to: "/p/$slug",
        params: { slug },
        search: { q: "", nota: search.q, year: search.year, page: 1, sort: "", item: id },
      });
    }
  };
  const linkFor = (issue: Issue) => wordHref(issue, search.q, search.year) || issue.href || "#";
  const sortItems = (items: Issue[]) => (search.sort ? [...items].sort(compareByOrder(search.sort)) : items);

  return (
    <div className="min-h-screen">
      <TopBar />
      <main className="mx-auto max-w-6xl px-4 pb-16">
        <Link to="/" className="mt-4 inline-flex min-h-11 items-center text-sm text-muted">
          Volver al mostrador
        </Link>
        <h1 className="nameplate mt-2 text-5xl">Buscar</h1>
        <p className="mt-3 max-w-xl text-sm text-muted">
          Una palabra busca en los diarios y en las revistas. Si la escribís entre comillas, tiene que aparecer junta.
        </p>
        <p className="mt-4 max-w-xl border border-rule bg-sheet px-3 py-2 text-sm text-ink">
          Archive.org carga lento. No sea ansioso y espere  :)
        </p>
        <form
          key={`${search.q}|${search.year}|${search.until}|${search.pub}`}
          className="mt-6 grid grid-cols-2 gap-3 sm:grid-cols-[6.5rem_6.5rem_minmax(0,1fr)_12rem]"
          onSubmit={(event) => {
            event.preventDefault();
            const data = new FormData(event.currentTarget);
            const q = String(data.get("q") || "");
            const year = String(data.get("year") || "");
            const until = String(data.get("until") || "");
            const pub = String(data.get("pub") || "");
            const word = q.trim();
            if (pub.startsWith("iai:")) {
              void navigate({
                to: "/iai/$slug",
                params: { slug: pub.slice("iai:".length) },
                search: { q: word.length >= 2 ? word : "" },
              });
              return;
            }
            if (pub.startsWith("americalee:")) {
              void navigate({
                to: "/americalee/$slug",
                params: { slug: pub.slice("americalee:".length) },
                search: { q: word.length >= 2 ? word : "" },
              });
              return;
            }
            if (pub.startsWith("ahira:") && word.length >= 2) {
              void navigate({
                to: "/ahira/$slug",
                params: { slug: pub.slice("ahira:".length) },
                search: { q: word, year, page: 1, item: "" },
              });
              return;
            }
            if (pub && word.length >= 2 && getPublication(pub)) {
              void navigate({
                to: "/p/$slug",
                params: { slug: pub },
                search: { q: "", nota: word, year, page: 1, sort: "", item: "" },
              });
              return;
            }
            go({ q, year, until, pub, sort: search.sort });
          }}
        >
          <label className="col-span-2 block sm:col-span-4">
            <span className="text-xs tracking-widest text-muted uppercase">Palabra</span>
            <input
              name="q"
              defaultValue={search.q}
              className="mt-1 h-12 w-full border border-ink bg-sheet px-3 text-base outline-none"
            />
          </label>
          <label className="block">
            <span className="text-xs tracking-widest text-muted uppercase">Desde</span>
            <input
              name="year"
              inputMode="numeric"
              defaultValue={search.year}
              className="mt-1 h-12 w-full border border-ink bg-sheet px-3 text-base outline-none"
            />
          </label>
          <label className="block">
            <span className="text-xs tracking-widest text-muted uppercase">Hasta</span>
            <input
              name="until"
              inputMode="numeric"
              defaultValue={search.until}
              className="mt-1 h-12 w-full border border-ink bg-sheet px-3 text-base outline-none"
            />
          </label>
          <label className="col-span-2 block sm:col-span-1">
            <span className="text-xs tracking-widest text-muted uppercase">Publicación</span>
            <select
              name="pub"
              defaultValue={search.pub}
              className="mt-1 h-12 w-full border border-ink bg-sheet px-3 text-base outline-none"
            >
              <option value="">Todas</option>
              {choices.map((item) => (
                <option key={item.id} value={item.id}>
                  {item.name}
                </option>
              ))}
            </select>
          </label>
          <label className="col-span-2 block sm:col-span-1">
            <span className="text-xs tracking-widest text-muted uppercase">Orden</span>
            <select
              value={notes ? search.sort : search.sort || "newest"}
              onChange={(event) => {
                const value = event.target.value as ResultOrder | "newest";
                const sort: ResultOrder = !notes && value === "newest" ? "" : value === "newest" ? "newest" : value;
                if (sort === search.sort) return;
                go({ sort });
              }}
              className="mt-1 h-12 w-full border border-ink bg-sheet px-3 text-base outline-none"
            >
              {notes ? <option value="">Relevancia</option> : null}
              <option value="newest">{notes ? "Más nuevos" : "Fecha, más nuevos"}</option>
              <option value="oldest">{notes ? "Más viejos" : "Fecha, más viejos"}</option>
              <option value="type">Tipo de publicación</option>
            </select>
          </label>
          <div className="col-span-2 flex gap-3 sm:col-span-4">
            <button
              type="submit"
              className="min-h-11 bg-ink px-4 text-sm text-paper transition-transform duration-150 ease-out active:scale-[0.96]"
            >
              Buscar
            </button>
            {search.q || search.year || search.until || search.pub ? (
              <button
                type="button"
                className="min-h-11 px-2 text-sm text-muted"
                onClick={() => go({ q: "", year: "", until: "", pub: "" })}
              >
                Limpiar
              </button>
            ) : null}
          </div>
        </form>

        {idle ? (
          <p className="mt-8 text-sm text-muted">Escribí una palabra, un año, o elegí una publicación.</p>
        ) : (
          <>
            {notes && (named.pubs.length > 0 || named.ahira.length > 0 || named.iai.length > 0 || named.ale.length > 0) ? (
              <div className="mt-6">
                <p className="text-xs tracking-widest text-muted uppercase">Publicaciones</p>
                {named.pubs.length ? (
                  <div className="mt-2 grid grid-cols-3 gap-2 sm:grid-cols-4 lg:grid-cols-6">
                    {named.pubs.map((pub) => (
                      <PubCard key={pub.slug} pub={pub} compact />
                    ))}
                  </div>
                ) : null}
                {named.ahira.length ? (
                  <div className="mt-2 grid grid-cols-3 gap-2 sm:grid-cols-4 lg:grid-cols-6">
                    {named.ahira.map((mag) => (
                      <AhiraCard key={mag.slug} mag={mag} compact />
                    ))}
                  </div>
                ) : null}
                {named.iai.length ? (
                  <div className="mt-2 grid grid-cols-3 gap-2 sm:grid-cols-4 lg:grid-cols-6">
                    {named.iai.map((title) => (
                      <IaiCard key={title.slug} title={title} compact />
                    ))}
                  </div>
                ) : null}
                {named.ale.length ? (
                  <div className="mt-2 grid grid-cols-3 gap-2 sm:grid-cols-4 lg:grid-cols-6">
                    {named.ale.map((title) => (
                      <AmericaLeeCard key={title.slug} title={title} compact />
                    ))}
                  </div>
                ) : null}
              </div>
            ) : null}
            {notes && (facets.length || iaiFacets.length || aleFacets.length) ? (
              <div className="mt-6">
                <p className="text-xs tracking-widest text-muted uppercase">Aparece en</p>
                <div className="mt-2 flex max-h-52 flex-wrap gap-2 overflow-y-auto">
                  <FilterChip active={!search.pub} label="Todas" onClick={() => go({ pub: "" })} />
                  {facets.map((facet) => (
                    <FilterChip
                      key={facet.id}
                      active={search.pub === facet.id}
                      label={`${facet.name} ${formatCount(facet.count)}`}
                      onClick={() => {
                        if (facet.id.startsWith("ahira:")) {
                          void navigate({
                            to: "/ahira/$slug",
                            params: { slug: facet.id.slice("ahira:".length) },
                            search: { q: search.q, year: search.year, page: 1, item: "" },
                          });
                          return;
                        }
                        void navigate({
                          to: "/p/$slug",
                          params: { slug: facet.id },
                          search: { q: "", nota: search.q, year: search.year, page: 1, sort: "", item: "" },
                        });
                      }}
                    />
                  ))}
                  {iaiFacets.map((facet) => (
                    <FilterChip
                      key={facet.id}
                      active={search.pub === facet.id}
                      label={`${facet.name} ${formatCount(facet.count)}`}
                      onClick={() => {
                        void navigate({
                          to: "/iai/$slug",
                          params: { slug: facet.id.slice("iai:".length) },
                          search: { q: search.q },
                        });
                      }}
                    />
                  ))}
                  {aleFacets.map((facet) => (
                    <FilterChip
                      key={facet.id}
                      active={search.pub === facet.id}
                      label={`${facet.name} ${formatCount(facet.count)}`}
                      onClick={() => {
                        void navigate({
                          to: "/americalee/$slug",
                          params: { slug: facet.id.slice("americalee:".length) },
                          search: { q: search.q },
                        });
                      }}
                    />
                  ))}
                </div>
                <p className="mt-2 max-w-xl text-sm text-muted">
                  El número es cuántos ejemplares traen esa palabra. En Ahira mira el sumario y el texto. En AméricaLee, las líneas del sumario. En Archive.org, la colección entera.
                </p>
              </div>
            ) : null}
            {aside ? <p className="mt-3 max-w-xl text-sm text-muted">{aside}</p> : null}
            {archiveDown ? (
              <div className="mt-4 max-w-xl text-sm text-ink">
                <p>Archive.org está caído o muy lento ahora; Ahira, IAI y AméricaLee siguen funcionando.</p>
                <div className="mt-2 flex gap-3">
                  <button
                    type="button"
                    onClick={() => {
                      diarios.retry();
                      revistas.retry();
                    }}
                    className="min-h-11 border border-ink px-3 text-sm"
                  >
                    Reintentar
                  </button>
                  <a
                    href={`https://archive.org/search?query=${encodeURIComponent(search.q)}`}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex min-h-11 items-center px-3 text-sm underline"
                  >
                    Buscar en archive.org
                  </a>
                </div>
              </div>
            ) : null}
            {wantDiarios ? (
              <WordSource
                label="Diarios"
                phase={diarios.phase}
                total={diarios.result?.total ?? 0}
                items={sortItems(diarios.result?.items ?? [])}
                staleAt={diarios.result?.stale ? diarios.result.at : undefined}
                note={diarios.result?.stale ? savedNote(diarios.result.at) : undefined}
                page={diarios.result?.page}
                pages={diarios.result?.pages}
                onPage={(page) => go({ page })}
                onRetry={() => diarios.retry()}
                showPub={!search.pub}
                showType={search.sort === "type"}
                linkFor={linkFor}
                onOpen={openHit}
              />
            ) : null}
            {wantRevistas ? (
              <WordSource
                label="Revistas"
                phase={revistas.phase}
                total={revistas.result?.total ?? 0}
                items={sortItems(revistas.result?.items ?? [])}
                staleAt={revistas.result?.stale ? revistas.result.at : undefined}
                note={revistas.result?.stale ? savedNote(revistas.result.at) : undefined}
                page={revistas.result?.page}
                pages={revistas.result?.pages}
                onPage={(page) => go({ page })}
                onRetry={() => revistas.retry()}
                showPub={!search.pub}
                showType={search.sort === "type"}
                linkFor={linkFor}
                onOpen={openHit}
              />
            ) : null}
            {wantAhira ? (
              <WordSource
                label="Ahira"
                phase={ahira.phase}
                total={ahira.result?.total ?? 0}
                items={sortItems(ahira.result?.items ?? [])}
                staleAt={ahira.result?.stale ? ahira.result.at : undefined}
                page={ahira.result?.page}
                pages={ahira.result?.pages}
                onPage={(page) => go({ page })}
                onRetry={() => ahira.retry()}
                showPub={!search.pub}
                showType={search.sort === "type"}
                linkFor={linkFor}
                onOpen={openHit}
              />
            ) : null}
            {wantIai ? (
              <WordSource
                label="IAI"
                phase={iai.phase}
                total={iai.result?.total ?? 0}
                items={sortItems(iai.result?.items ?? [])}
                staleAt={iai.result?.stale ? iai.result.at : undefined}
                page={iai.result?.page}
                pages={iai.result?.pages}
                onPage={(page) => go({ page })}
                onRetry={() => iai.retry()}
                showPub={!search.pub}
                showType={search.sort === "type"}
                linkFor={linkFor}
                onOpen={openHit}
              />
            ) : null}
            {wantAmericalee ? (
              <WordSource
                label="AméricaLee (CeDInCI)"
                phase={americalee.phase}
                total={americalee.result?.total ?? 0}
                items={sortItems(americalee.result?.items ?? [])}
                staleAt={americalee.result?.stale ? americalee.result.at : undefined}
                page={americalee.result?.page}
                pages={americalee.result?.pages}
                onPage={(page) => go({ page })}
                onRetry={() => americalee.retry()}
                showPub={!search.pub}
                showType={search.sort === "type"}
                linkFor={linkFor}
                onOpen={openHit}
              />
            ) : null}
            {!notes && browseState === "loading" ? <p className="mt-6 text-sm text-muted">Buscando…</p> : null}
            {!notes && browse ? (
              <IssueBrowser
                result={browse}
                page={search.page}
                onPage={(page) => void navigate({ search: (prev) => ({ ...prev, page }) })}
                activeId={search.item}
                onOpen={(id) => void navigate({ search: (prev) => ({ ...prev, item: id }) })}
                onClose={() => void navigate({ search: (prev) => ({ ...prev, item: "" }) })}
                fallbackSlug={search.pub}
                fallbackName={chosen || "Diarios y revistas"}
                showPub={!search.pub}
                showType={search.sort === "type"}
                kind="issues"
                onlyListed
              />
            ) : null}
          </>
        )}
      </main>
    </div>
  );
}

function callSource(run: () => Promise<SourceResult>): Promise<SourceResult> {
  return run().catch(() => ({ ok: false as const }));
}

function yearOk(date: string | undefined, from: string, until: string): boolean {
  if (!from && !until) return true;
  const year = Number(date?.slice(0, 4));
  if (!year) return false;
  if (from && year < Number(from)) return false;
  if (until && year > Number(until)) return false;
  return true;
}

function hitsFromIssues(items: Issue[]): IaiHit[] {
  return items
    .filter((issue) => issue.id.startsWith("iai:"))
    .map((issue) => ({
      magazine: issue.pubName || "",
      slug: (issue.pubSlug || "").slice("iai:".length),
      issue: "",
      article: issue.title,
      author: "",
      image: issue.image || "",
      link: issue.href || "",
      page: issue.page ? String(issue.page) : "",
    }));
}

function stripIndexNotice(result: IssueResult | undefined): IssueResult {
  if (!result?.ok || !result.notice) return result ?? { ok: false, message: "No se pudo buscar." };
  if (!result.notice.includes("índice de diarios") && !result.notice.includes("no contestó")) return result;
  return { ...result, notice: undefined };
}

function iaiChips(items: IaiHit[], existing: { name: string }[]) {
  const taken = new Set(existing.map((facet) => norm(facet.name)));
  const groups = new Map<string, { id: string; name: string; count: number; articles: string[] }>();
  for (const item of items) {
    if (!item.slug || item.slug === "cinegraf") continue;
    const name = item.magazine && item.magazine !== "IAI" ? item.magazine : item.article || item.issue || "Revista";
    const current = groups.get(item.slug);
    if (current) {
      current.count += 1;
      if (item.article) current.articles.push(item.article);
      continue;
    }
    groups.set(item.slug, { id: `iai:${item.slug}`, name, count: 1, articles: item.article ? [item.article] : [] });
  }
  return [...groups.values()]
    .map((group) => {
      const articles = [...new Set(group.articles)];
      const name = taken.has(norm(group.name)) && articles.length === 1 ? articles[0] : group.name;
      return { id: group.id, name, count: group.count };
    })
    .sort((a, b) => b.count - a.count || a.name.localeCompare(b.name, "es"));
}

function aleChips(items: Issue[], existing: { name: string }[]) {
  const taken = new Set(existing.map((facet) => norm(facet.name)));
  const groups = new Map<string, { id: string; name: string; count: number; lines: string[] }>();
  for (const item of items) {
    const slug = (item.pubSlug || "").slice("americalee:".length);
    if (!slug) continue;
    const name = item.pubName || "Revista";
    const current = groups.get(slug);
    if (current) {
      current.count += 1;
      if (item.title) current.lines.push(item.title);
      continue;
    }
    groups.set(slug, { id: `americalee:${slug}`, name, count: 1, lines: item.title ? [item.title] : [] });
  }
  return [...groups.values()]
    .map((group) => {
      const lines = [...new Set(group.lines)];
      const name = taken.has(norm(group.name)) && lines.length === 1 ? lines[0] : group.name;
      return { id: group.id, name, count: group.count };
    })
    .sort((a, b) => b.count - a.count || a.name.localeCompare(b.name, "es"));
}

function FilterChip({ active, label, onClick }: { active: boolean; label: string; onClick: () => void }) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={`min-h-11 max-w-full border px-2 text-left text-sm leading-snug break-words whitespace-normal transition-transform duration-150 ease-out active:scale-[0.96] ${
        active ? "border-stamp bg-stamp/10 text-ink" : "border-rule text-muted"
      }`}
    >
      {label}
    </button>
  );
}

function SearchFailed({ reset }: { reset: () => void }) {
  return (
    <main className="mx-auto flex min-h-screen max-w-xl flex-col justify-center gap-4 px-6">
      <h1 className="nameplate text-4xl">La búsqueda no llegó</h1>
      <p className="text-sm text-muted">
        El archivo tardó demasiado y se cortó la conexión. No se rompió la página: probá de nuevo.
      </p>
      <div className="flex gap-4">
        <button type="button" onClick={() => reset()} className="min-h-11 bg-ink px-4 text-sm text-paper">
          Probar de nuevo
        </button>
        <Link to="/" className="inline-flex min-h-11 items-center text-sm text-muted">
          Volver al mostrador
        </Link>
      </div>
    </main>
  );
}

