import { n as getAhiraMag } from "./ahira-DaOZw7E_.mjs";
import { t as createServerFn } from "./ssr.mjs";
import { A as yearSpan, _ as publicationForIssue, d as getPublication, h as orderItems, p as noteClause, r as compareByOrder } from "./archive-CEP4cS8h.mjs";
import { a as searchIssues, i as searchAhira, n as issuesFromSurveys, o as searchNotes, r as pressWordSearch } from "./archive.functions-w6PPvop7.mjs";
import { t as createServerRpc } from "./createServerRpc-A6pJPYTF.mjs";
import { n as catalogLabel } from "./catalog-CqNI3scy.mjs";
//#region node_modules/.nitro/vite/services/ssr/assets/kiosk.functions-BileB3CJ.js
var corpusCache = /* @__PURE__ */ new Map();
var corpusInflight = /* @__PURE__ */ new Map();
var CORPUS_TTL = 6e5;
function pageSlice(items, page, notice, total = items.length) {
	const start = (page - 1) * 50;
	const count = Math.max(total, items.length);
	return {
		ok: true,
		total: count,
		page,
		pages: Math.max(1, Math.ceil(count / 50)),
		items: items.slice(start, start + 50),
		notice
	};
}
function weave(left, right) {
	const out = [];
	const length = Math.max(left.length, right.length);
	for (let index = 0; index < length; index += 1) {
		if (index < left.length) out.push(left[index]);
		if (index < right.length) out.push(right[index]);
	}
	return out;
}
function cacheReady(entry) {
	if (!entry || Date.now() - entry.at >= CORPUS_TTL || entry.value.partial) return false;
	if (!entry.value.sources?.length && !entry.value.surveys?.length) return false;
	if (entry.value.archiveHits.length === 0 && entry.value.surveys.length === 0 && entry.value.notice?.includes("no contestó")) return false;
	return true;
}
async function loadCorpus(q, year, wave = "all", countsOnly = false) {
	const clause = noteClause(q);
	const key = `v9|${clause}|y=${year}|${countsOnly ? "dates" : "hits"}`;
	const cached = corpusCache.get(key);
	if (cacheReady(cached)) return cached.value;
	if (wave === 1 && cached?.value.partial && Date.now() - cached.at < CORPUS_TTL) return cached.value;
	if (!clause) return {
		archiveHits: [],
		archiveTotal: 0,
		sources: [],
		surveys: [],
		ahiraIssues: [],
		facets: []
	};
	const inflightKey = `${key}|${wave}`;
	const pending = corpusInflight.get(inflightKey);
	if (pending) return pending;
	const job = loadCorpusFresh(q, year, clause, wave === 1 ? {
		start: 0,
		end: 2
	} : wave === 2 ? {
		start: 2,
		end: 99
	} : void 0, wave === 2 ? cached?.value : void 0, countsOnly).then((value) => {
		value.partial = wave === 1 && value.parts > 2;
		if (!(value.archiveHits.length === 0 && value.notice?.includes("no contestó")) || wave === 2) {
			corpusCache.set(key, {
				at: Date.now(),
				value
			});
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
function within(promise, ms, fallback) {
	return new Promise((resolve) => {
		const timer = setTimeout(() => resolve(fallback), ms);
		promise.then((value) => {
			clearTimeout(timer);
			resolve(value);
		}, () => {
			clearTimeout(timer);
			resolve(fallback);
		});
	});
}
async function loadCorpusFresh(q, year, clause, range, previous, countsOnly = false) {
	const { collectAhira } = await import("./ahira.server-B0LDx_Gd.mjs");
	const emptyPress = {
		hits: [],
		failed: 0,
		parts: 0,
		total: 0,
		sources: [],
		surveys: []
	};
	const [pressResult, ahiraResult] = await Promise.allSettled([previous?.sources?.length ? Promise.resolve({
		hits: previous.archiveHits,
		failed: 0,
		parts: previous.sources.length,
		total: previous.archiveTotal,
		sources: previous.sources,
		surveys: previous.surveys
	}) : pressWordSearch(clause, year, !countsOnly), previous ? Promise.resolve(null) : within(collectAhira({
		q,
		year,
		deadline: Date.now() + 7e3
	}), 8e3, null)]);
	const press = pressResult.status === "fulfilled" ? pressResult.value : emptyPress;
	const ahira = ahiraResult.status === "fulfilled" ? ahiraResult.value : null;
	const notes = press;
	const surveys = press.surveys;
	const facets = /* @__PURE__ */ new Map();
	for (const facet of previous?.facets ?? ahira?.facets ?? []) facets.set(facet.id, {
		...facet,
		name: previous ? facet.name : catalogLabel(facet.id)
	});
	const archiveHits = [...previous?.archiveHits ?? []];
	const seen = new Set(archiveHits.map((row) => row.issue.id));
	for (const row of notes.hits) {
		if (seen.has(row.issue.id)) continue;
		seen.add(row.issue.id);
		const pub = publicationForIssue(row.issue.title, row.issue.collections);
		const issue = pub ? {
			...row.issue,
			pubSlug: pub.slug,
			pubName: pub.name
		} : row.issue;
		archiveHits.push({
			score: row.score,
			issue
		});
		if (!pub) continue;
		const current = facets.get(pub.slug);
		if (current) current.count += 1;
		else facets.set(pub.slug, {
			id: pub.slug,
			name: catalogLabel(pub.slug),
			count: 1
		});
	}
	for (const survey of surveys) facets.set(survey.slug, {
		id: survey.slug,
		name: catalogLabel(survey.slug),
		count: survey.count
	});
	const archiveMiss = notes.failed ? notes.failed === (range ? Math.max(0, Math.min(notes.parts, range.end) - range.start) : notes.parts) && archiveHits.length === 0 ? "El índice de diarios no contestó. Probá de nuevo en un momento." : "Una parte del archivo no contestó. Si falta una publicación, elegila por el nombre." : "";
	const notice = [previous?.notice && !previous.notice.includes("no contestó") ? previous.notice : ahira?.notice, archiveMiss].filter(Boolean).join(" ");
	return {
		archiveHits,
		archiveTotal: previous?.sources?.length ? previous.archiveTotal : notes.total,
		sources: previous?.sources?.length ? previous.sources : notes.sources,
		surveys,
		ahiraIssues: previous?.ahiraIssues ?? ahira?.issues ?? [],
		facets: [...facets.values()].sort((a, b) => b.count - a.count || a.name.localeCompare(b.name, "es")),
		notice: notice || void 0,
		parts: notes.parts
	};
}
function mixedPage(corpus, order, page) {
	const archive = [...corpus.archiveHits].sort((a, b) => b.score - a.score).map((row) => row.issue);
	const total = (corpus.archiveTotal || archive.length) + corpus.ahiraIssues.length;
	if (order) return pageSlice([...archive, ...corpus.ahiraIssues].sort(compareByOrder(order)), page, corpus.notice, total);
	return pageSlice(weave(archive, [...corpus.ahiraIssues].sort(compareByOrder("newest"))), page, corpus.notice, total);
}
async function browse(input) {
	const ahiraSlug = input.pub.startsWith("ahira:") ? input.pub.slice(6) : "";
	const archiveScope = ahiraSlug ? "" : input.pub || "todo";
	const order = input.sort;
	const archiveSort = order === "oldest" ? "oldest" : order === "newest" ? "newest" : "";
	const [archive, ahira] = await Promise.all([archiveScope ? searchIssues({ data: {
		scope: archiveScope,
		q: "",
		year: input.year,
		page: input.page,
		sort: archiveSort
	} }) : Promise.resolve(null), !input.pub || ahiraSlug ? searchAhira({ data: {
		slug: ahiraSlug,
		q: "",
		year: input.year,
		page: input.page,
		sort: order || "newest"
	} }) : Promise.resolve(null)]);
	if (archive && !ahira) return {
		result: order ? orderItems(archive, order) : archive,
		facets: [],
		archive: "ready"
	};
	if (ahira && !archive) return {
		result: ahira,
		facets: [],
		archive: "ready"
	};
	if (!archive?.ok && !ahira?.ok) return {
		result: {
			ok: false,
			message: archive && !archive.ok ? archive.message : ahira && !ahira.ok ? ahira.message : "No se pudo buscar."
		},
		facets: [],
		archive: "ready"
	};
	const items = [...archive?.ok ? archive.items : [], ...ahira?.ok ? ahira.items : []].sort(compareByOrder(order || "newest"));
	const total = (archive?.ok ? archive.total : 0) + (ahira?.ok ? ahira.total : 0);
	const pages = Math.max(archive?.ok ? archive.pages : 1, ahira?.ok ? ahira.pages : 1, 1);
	const notice = [archive && !archive.ok ? archive.message : archive?.ok ? archive.notice : "", ahira && !ahira.ok ? ahira.message : ahira?.ok ? ahira.notice : ""].filter(Boolean).join(" ");
	return {
		result: {
			ok: true,
			total,
			page: input.page,
			pages,
			items,
			notice: notice || void 0
		},
		facets: [],
		archive: "ready"
	};
}
function readQuery(data) {
	const q = (data.q || "").trim().slice(0, 80);
	const year = yearSpan(data.year, data.until);
	const page = Math.min(200, Math.max(1, Math.floor(data.page || 1)));
	const sort = data.sort === "newest" || data.sort === "oldest" || data.sort === "type" ? data.sort : "";
	const rawPub = (data.pub || "").trim();
	return {
		q,
		year,
		page,
		sort,
		pub: rawPub.startsWith("ahira:") ? getAhiraMag(rawPub.slice(6)) ? rawPub : "" : getPublication(rawPub) ? rawPub : "",
		notes: q.length >= 2
	};
}
async function present(corpus, query, archive) {
	const { pub, sort, page } = query;
	if (pub.startsWith("ahira:")) {
		const mine = corpus.ahiraIssues.filter((issue) => issue.pubSlug === pub).slice();
		mine.sort(compareByOrder(sort || "newest"));
		return {
			result: pageSlice(mine, page, corpus.notice),
			facets: corpus.facets,
			archive
		};
	}
	if (pub && archive === "pending") return {
		result: {
			ok: true,
			total: 0,
			page,
			pages: 1,
			items: []
		},
		facets: corpus.facets,
		archive
	};
	if (sort === "newest" || sort === "oldest") {
		const pool = pub ? corpus.surveys.filter((survey) => survey.slug === pub) : corpus.surveys;
		if (pool.some((survey) => survey.years.length)) {
			const merged = [...(await issuesFromSurveys(pool, sort, page * 50, noteClause(query.q), Date.now() + 8e3)).map((issue) => {
				const found = publicationForIssue(issue.title, issue.collections);
				return found ? {
					...issue,
					pubSlug: found.slug,
					pubName: found.name
				} : issue;
			}), ...pub ? [] : corpus.ahiraIssues].sort(compareByOrder(sort));
			const total = pool.reduce((sum, survey) => sum + survey.count, 0) + (pub ? 0 : corpus.ahiraIssues.length);
			return {
				result: pageSlice(merged, page, corpus.notice, total),
				facets: corpus.facets,
				archive
			};
		}
	}
	return {
		result: mixedPage(corpus, sort, page),
		facets: corpus.facets,
		archive
	};
}
async function answer(data, full) {
	const query = readQuery(data);
	if (!query.notes && !query.year && !query.pub) return {
		result: {
			ok: true,
			total: 0,
			page: 1,
			pages: 1,
			items: []
		},
		facets: [],
		archive: "ready"
	};
	if (!query.notes) return browse({
		year: query.year,
		page: query.page,
		sort: query.sort,
		pub: query.pub
	});
	const key = `v9|${noteClause(query.q)}|y=${query.year}`;
	const cached = corpusCache.get(key);
	if (!full) {
		if (cacheReady(cached)) {
			if (query.pub && !query.pub.startsWith("ahira:")) {
				if (query.sort === "newest" || query.sort === "oldest") return await present(cached.value, query, "ready");
				return {
					result: await searchNotes({ data: {
						scope: query.pub,
						q: query.q,
						page: query.page,
						year: query.year
					} }),
					facets: cached.value.facets,
					archive: "ready"
				};
			}
			return await present(cached.value, query, "ready");
		}
	}
	const wave = data.wave === 2 ? 2 : data.wave === 1 ? 1 : "all";
	if (query.pub && !query.pub.startsWith("ahira:")) {
		if (query.sort === "newest" || query.sort === "oldest") return await present(await loadCorpus(query.q, query.year, "all", true), query, "ready");
		return {
			result: await searchNotes({ data: {
				scope: query.pub,
				q: query.q,
				page: query.page,
				year: query.year,
				sort: ""
			} }),
			facets: [],
			archive: "ready"
		};
	}
	const corpus = await loadCorpus(query.q, query.year, wave, query.sort === "newest" || query.sort === "oldest");
	return await present(corpus, query, corpus.partial ? "pending" : "ready");
}
var searchKiosk_createServerFn_handler = createServerRpc({
	id: "15bc69768b46c9b0f312e7a2e013f4b6864058843a236cc76d5123d076aeb9d7",
	name: "searchKiosk",
	filename: "src/lib/kiosk.functions.ts"
}, (opts) => searchKiosk.__executeServer(opts));
var searchKiosk = createServerFn({ method: "GET" }).validator((input) => input).handler(searchKiosk_createServerFn_handler, async ({ data }) => {
	try {
		return await answer(data, true);
	} catch (error) {
		console.error("[search]", error);
		return {
			result: {
				ok: false,
				message: "La búsqueda se cortó antes de terminar. Probá de nuevo en un momento."
			},
			facets: [],
			archive: "ready"
		};
	}
});
var completeWordSearch_createServerFn_handler = createServerRpc({
	id: "88818cb165aa5c317ba266bc4ff1fbff4e45a9cb8d47b4ba12e8386662c5321a",
	name: "completeWordSearch",
	filename: "src/lib/kiosk.functions.ts"
}, (opts) => completeWordSearch.__executeServer(opts));
var completeWordSearch = createServerFn({ method: "GET" }).validator((input) => input).handler(completeWordSearch_createServerFn_handler, ({ data }) => answer(data, true));
//#endregion
export { completeWordSearch_createServerFn_handler, searchKiosk_createServerFn_handler };
