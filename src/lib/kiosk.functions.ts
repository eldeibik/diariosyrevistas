import { createServerFn } from "@tanstack/react-start";
import { getAhiraMag } from "@/data/ahira";
import { catalogLabel } from "@/data/catalog";
import { getPublication, publicationForIssue } from "@/data/publications";
import { searchAhira } from "@/lib/ahira.functions";
import { issuesFromSurveys, pressWordSearch, searchIssues, searchNotes, type NoteSource, type NoteSurvey } from "@/lib/archive.functions";
import {
  PAGE_SIZE,
  compareByOrder,
  noteClause,
  orderItems,
  yearSpan,
  type Issue,
  type IssueResult,
  type PubFacet,
  type ResultOrder,
} from "@/lib/archive";

type KioskInput = {
  q?: string;
  year?: string;
  until?: string;
  page?: number;
  sort?: ResultOrder;
  pub?: string;
  wave?: number;
};

export type KioskSearch = {
  result: IssueResult;
  facets: PubFacet[];
  archive: "ready" | "pending";
};

type Corpus = {
  archiveHits: { score: number; issue: Issue }[];
  archiveTotal: number;
  sources: NoteSource[];
  surveys: NoteSurvey[];
  ahiraIssues: Issue[];
  facets: PubFacet[];
  notice?: string;
  partial?: boolean;
};

const corpusCache = new Map<string, { at: number; value: Corpus }>();
const corpusInflight = new Map<string, Promise<Corpus>>();
const CORPUS_TTL = 10 * 60 * 1000;
let corpusPanoramaVersion = "";

async function refreshCorpusPanorama(): Promise<void> {
  const { panoramaVersion } = await import("./ahira-panorama.server");
  const version = panoramaVersion();
  if (version !== corpusPanoramaVersion) {
    corpusPanoramaVersion = version;
    corpusCache.clear();
    corpusInflight.clear();
  }
}

function pageSlice(items: Issue[], page: number, notice?: string, total = items.length): IssueResult {
  const start = (page - 1) * PAGE_SIZE;
  const count = Math.max(total, items.length);
  return {
    ok: true,
    total: count,
    page,
    pages: Math.max(1, Math.ceil(count / PAGE_SIZE)),
    items: items.slice(start, start + PAGE_SIZE),
    notice,
  };
}

function weave(left: Issue[], right: Issue[]): Issue[] {
  const out: Issue[] = [];
  const length = Math.max(left.length, right.length);
  for (let index = 0; index < length; index += 1) {
    if (index < left.length) out.push(left[index]);
    if (index < right.length) out.push(right[index]);
  }
  return out;
}

function cacheReady(entry: { at: number; value: Corpus } | undefined): boolean {
  if (!entry || Date.now() - entry.at >= CORPUS_TTL || entry.value.partial) return false;
  if (!entry.value.sources?.length && !entry.value.surveys?.length) return false;
  if (entry.value.archiveHits.length === 0 && entry.value.surveys.length === 0 && entry.value.notice?.includes("no contestó")) return false;
  return true;
}

async function loadCorpus(q: string, year: string, wave: 1 | 2 | "all" = "all", countsOnly = false): Promise<Corpus> {
  await refreshCorpusPanorama();
  const clause = noteClause(q);
  const key = `v9|${clause}|y=${year}|${countsOnly ? "dates" : "hits"}`;
  const cached = corpusCache.get(key);
  if (cacheReady(cached)) return cached!.value;
  if (wave === 1 && cached?.value.partial && Date.now() - cached.at < CORPUS_TTL) return cached.value;
  if (!clause) return { archiveHits: [], archiveTotal: 0, sources: [], surveys: [], ahiraIssues: [], facets: [] };

  const inflightKey = `${key}|${wave}`;
  const pending = corpusInflight.get(inflightKey);
  if (pending) return pending;

  const range = wave === 1 ? { start: 0, end: 2 } : wave === 2 ? { start: 2, end: 99 } : undefined;
  const previous = wave === 2 ? cached?.value : undefined;
  const job = loadCorpusFresh(q, year, clause, range, previous, countsOnly).then((value) => {
    const more = wave === 1 && value.parts > 2;
    value.partial = more;
    const failedEmpty = value.archiveHits.length === 0 && value.notice?.includes("no contestó");
    if (!failedEmpty || wave === 2) {
      corpusCache.set(key, { at: Date.now(), value });
      if (corpusCache.size > 12) {
        const oldest = corpusCache.keys().next().value;
        if (oldest) corpusCache.delete(oldest);
      }
    }
    return value;
  });
  corpusInflight.set(inflightKey, job);
  try {
    return await job;
  } finally {
    corpusInflight.delete(inflightKey);
  }
}

function within<T>(promise: Promise<T>, ms: number, fallback: T): Promise<T> {
  return new Promise((resolve) => {
    const timer = setTimeout(() => resolve(fallback), ms);
    promise.then(
      (value) => {
        clearTimeout(timer);
        resolve(value);
      },
      () => {
        clearTimeout(timer);
        resolve(fallback);
      },
    );
  });
}

async function loadCorpusFresh(
  q: string,
  year: string,
  clause: string,
  range: { start: number; end: number } | undefined,
  previous: Corpus | undefined,
  countsOnly = false,
): Promise<Corpus & { parts: number }> {
  const { collectAhira } = await import("./ahira.server");
  const emptyPress = {
    hits: [] as { score: number; issue: Issue }[],
    failed: 0,
    parts: 0,
    total: 0,
    sources: [] as NoteSource[],
    surveys: [] as NoteSurvey[],
  };
  const [pressResult, ahiraResult] = await Promise.allSettled([
    previous?.sources?.length
      ? Promise.resolve({
          hits: previous.archiveHits,
          failed: 0,
          parts: previous.sources.length,
          total: previous.archiveTotal,
          sources: previous.sources,
          surveys: previous.surveys,
        })
      : pressWordSearch(clause, year, !countsOnly),
    previous ? Promise.resolve(null) : within(collectAhira({ q, year, deadline: Date.now() + 7000 }), 8000, null),
  ]);
  const press = pressResult.status === "fulfilled" ? pressResult.value : emptyPress;
  const ahira = ahiraResult.status === "fulfilled" ? ahiraResult.value : null;
  const notes = press;
  const surveys = press.surveys;

  const facets = new Map<string, PubFacet>();
  for (const facet of previous?.facets ?? ahira?.facets ?? []) {
    facets.set(facet.id, { ...facet, name: previous ? facet.name : catalogLabel(facet.id) });
  }

  const archiveHits: Corpus["archiveHits"] = [...(previous?.archiveHits ?? [])];
  const seen = new Set(archiveHits.map((row) => row.issue.id));
  for (const row of notes.hits) {
    if (seen.has(row.issue.id)) continue;
    seen.add(row.issue.id);
    const pub = publicationForIssue(row.issue.title, row.issue.collections);
    const issue = pub ? { ...row.issue, pubSlug: pub.slug, pubName: pub.name } : row.issue;
    archiveHits.push({ score: row.score, issue });
    if (!pub) continue;
    const current = facets.get(pub.slug);
    if (current) current.count += 1;
    else facets.set(pub.slug, { id: pub.slug, name: catalogLabel(pub.slug), count: 1 });
  }
  for (const survey of surveys) {
    facets.set(survey.slug, { id: survey.slug, name: catalogLabel(survey.slug), count: survey.count });
  }

  const archiveMiss = notes.failed
    ? notes.failed === (range ? Math.max(0, Math.min(notes.parts, range.end) - range.start) : notes.parts) &&
      archiveHits.length === 0
      ? "El índice de diarios no contestó. Probá de nuevo en un momento."
      : "Una parte del archivo no contestó. Si falta una publicación, elegila por el nombre."
    : "";
  const notice = [previous?.notice && !previous.notice.includes("no contestó") ? previous.notice : ahira?.notice, archiveMiss]
    .filter(Boolean)
    .join(" ");

  return {
    archiveHits,
    archiveTotal: previous?.sources?.length ? previous.archiveTotal : notes.total,
    sources: previous?.sources?.length ? previous.sources : notes.sources,
    surveys,
    ahiraIssues: previous?.ahiraIssues ?? ahira?.issues ?? [],
    facets: [...facets.values()].sort((a, b) => b.count - a.count || a.name.localeCompare(b.name, "es")),
    notice: notice || undefined,
    parts: notes.parts,
  };
}

function mixedPage(corpus: Corpus, order: ResultOrder, page: number): IssueResult {
  const archive = [...corpus.archiveHits].sort((a, b) => b.score - a.score).map((row) => row.issue);
  const total = (corpus.archiveTotal || archive.length) + corpus.ahiraIssues.length;
  if (order) {
    const merged = [...archive, ...corpus.ahiraIssues].sort(compareByOrder(order));
    return pageSlice(merged, page, corpus.notice, total);
  }
  const ahira = [...corpus.ahiraIssues].sort(compareByOrder("newest"));
  return pageSlice(weave(archive, ahira), page, corpus.notice, total);
}

async function browse(input: {
  year: string;
  page: number;
  sort: ResultOrder;
  pub: string;
}): Promise<KioskSearch> {
  const ahiraSlug = input.pub.startsWith("ahira:") ? input.pub.slice("ahira:".length) : "";
  const archiveScope = ahiraSlug ? "" : input.pub || "todo";
  const order = input.sort;
  const archiveSort = order === "oldest" ? "oldest" : order === "newest" ? "newest" : "";
  const [archive, ahira] = await Promise.all([
    archiveScope
      ? searchIssues({
          data: { scope: archiveScope, q: "", year: input.year, page: input.page, sort: archiveSort },
        })
      : Promise.resolve(null),
    !input.pub || ahiraSlug
      ? searchAhira({
          data: { slug: ahiraSlug, q: "", year: input.year, page: input.page, sort: order || "newest" },
        })
      : Promise.resolve(null),
  ]);

  if (archive && !ahira) return { result: order ? orderItems(archive, order) : archive, facets: [], archive: "ready" };
  if (ahira && !archive) return { result: ahira, facets: [], archive: "ready" };
  if (!archive?.ok && !ahira?.ok) {
    return {
      result: {
        ok: false,
        message: archive && !archive.ok ? archive.message : ahira && !ahira.ok ? ahira.message : "No se pudo buscar.",
      },
      facets: [],
      archive: "ready",
    };
  }

  const items = [...(archive?.ok ? archive.items : []), ...(ahira?.ok ? ahira.items : [])].sort(
    compareByOrder(order || "newest"),
  );
  const total = (archive?.ok ? archive.total : 0) + (ahira?.ok ? ahira.total : 0);
  const pages = Math.max(archive?.ok ? archive.pages : 1, ahira?.ok ? ahira.pages : 1, 1);
  const notice = [
    archive && !archive.ok ? archive.message : archive?.ok ? archive.notice : "",
    ahira && !ahira.ok ? ahira.message : ahira?.ok ? ahira.notice : "",
  ]
    .filter(Boolean)
    .join(" ");
  return {
    result: { ok: true, total, page: input.page, pages, items, notice: notice || undefined },
    facets: [],
    archive: "ready",
  };
}

function readQuery(data: KioskInput) {
  const q = (data.q || "").trim().slice(0, 80);
  const year = yearSpan(data.year, data.until);
  const page = Math.min(200, Math.max(1, Math.floor(data.page || 1)));
  const sort: ResultOrder = data.sort === "newest" || data.sort === "oldest" || data.sort === "type" ? data.sort : "";
  const rawPub = (data.pub || "").trim();
  const pub = rawPub.startsWith("ahira:")
    ? getAhiraMag(rawPub.slice("ahira:".length))
      ? rawPub
      : ""
    : getPublication(rawPub)
      ? rawPub
      : "";
  return { q, year, page, sort, pub, notes: q.length >= 2 };
}

async function present(corpus: Corpus, query: ReturnType<typeof readQuery>, archive: "ready" | "pending"): Promise<KioskSearch> {
  const { pub, sort, page } = query;
  if (pub.startsWith("ahira:")) {
    const mine = corpus.ahiraIssues.filter((issue) => issue.pubSlug === pub).slice();
    mine.sort(compareByOrder(sort || "newest"));
    return { result: pageSlice(mine, page, corpus.notice), facets: corpus.facets, archive };
  }
  if (pub && archive === "pending") {
    return {
      result: { ok: true, total: 0, page, pages: 1, items: [] },
      facets: corpus.facets,
      archive,
    };
  }
  if ((sort === "newest" || sort === "oldest")) {
    const pool = pub ? corpus.surveys.filter((survey) => survey.slug === pub) : corpus.surveys;
    if (pool.some((survey) => survey.years.length)) {
      const dated = await issuesFromSurveys(pool, sort, page * PAGE_SIZE, noteClause(query.q), Date.now() + 8000);
      const named = dated.map((issue) => {
        const found = publicationForIssue(issue.title, issue.collections);
        return found ? { ...issue, pubSlug: found.slug, pubName: found.name } : issue;
      });
      const merged = [...named, ...(pub ? [] : corpus.ahiraIssues)].sort(compareByOrder(sort));
      const total = pool.reduce((sum, survey) => sum + survey.count, 0) + (pub ? 0 : corpus.ahiraIssues.length);
      return { result: pageSlice(merged, page, corpus.notice, total), facets: corpus.facets, archive };
    }
  }
  return { result: mixedPage(corpus, sort, page), facets: corpus.facets, archive };
}

async function ahiraCorpus(q: string, year: string): Promise<Corpus> {
  const { collectAhira } = await import("./ahira.server");
  const ahira = await collectAhira({ q, year });
  return {
    archiveHits: [],
    archiveTotal: 0,
    sources: [],
    surveys: [],
    ahiraIssues: ahira.issues,
    facets: ahira.facets
      .map((facet) => ({ ...facet, name: catalogLabel(facet.id) }))
      .sort((a, b) => b.count - a.count || a.name.localeCompare(b.name, "es")),
    notice: ahira.notice,
  };
}

async function answer(data: KioskInput, full: boolean): Promise<KioskSearch> {
  const query = readQuery(data);
  if (!query.notes && !query.year && !query.pub) {
    return { result: { ok: true, total: 0, page: 1, pages: 1, items: [] }, facets: [], archive: "ready" };
  }
  if (!query.notes) return browse({ year: query.year, page: query.page, sort: query.sort, pub: query.pub });

  await refreshCorpusPanorama();
  const clause = noteClause(query.q);
  const key = `v9|${clause}|y=${query.year}`;
  const cached = corpusCache.get(key);
  if (!full) {
    if (cacheReady(cached)) {
      if (query.pub && !query.pub.startsWith("ahira:")) {
        if (query.sort === "newest" || query.sort === "oldest") return await present(cached!.value, query, "ready");
        const scoped = await searchNotes({ data: { scope: query.pub, q: query.q, page: query.page, year: query.year } });
        return { result: scoped, facets: cached!.value.facets, archive: "ready" };
      }
      return await present(cached!.value, query, "ready");
    }
  }

  const wave = data.wave === 2 ? 2 : data.wave === 1 ? 1 : "all";
  if (query.pub && !query.pub.startsWith("ahira:")) {
    if (query.sort === "newest" || query.sort === "oldest") {
      const corpus = await loadCorpus(query.q, query.year, "all", true);
      return await present(corpus, query, "ready");
    }
    const scoped = await searchNotes({
      data: { scope: query.pub, q: query.q, page: query.page, year: query.year, sort: "" },
    });
    return { result: scoped, facets: [], archive: "ready" };
  }
  const corpus = await loadCorpus(query.q, query.year, wave, query.sort === "newest" || query.sort === "oldest");
  return await present(corpus, query, corpus.partial ? "pending" : "ready");
}

export const searchKiosk = createServerFn({ method: "GET" })
  .validator((input: KioskInput) => input)
  .handler(async ({ data }) => {
    try {
      return await answer(data, true);
    } catch (error) {
      console.error("[search]", error);
      return {
        result: {
          ok: false as const,
          message: "La búsqueda se cortó antes de terminar. Probá de nuevo en un momento.",
        },
        facets: [],
        archive: "ready" as const,
      };
    }
  });

export const completeWordSearch = createServerFn({ method: "GET" })
  .validator((input: KioskInput) => input)
  .handler(({ data }) => answer(data, true));
