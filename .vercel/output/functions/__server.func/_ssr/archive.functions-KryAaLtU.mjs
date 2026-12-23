import { t as createServerFn } from "./ssr.mjs";
import { C as sanitizeText, a as dateStamp, d as getPublication, m as opensFromTheStart, n as collectionNames, p as noteClause, r as compareByOrder, t as cleanSpan, y as publications } from "./archive-CEP4cS8h.mjs";
import { t as createServerRpc } from "./createServerRpc-A6pJPYTF.mjs";
//#region node_modules/.nitro/vite/services/ssr/assets/archive.functions-KryAaLtU.js
var cache = /* @__PURE__ */ new Map();
var TTL = 18e4;
function asText(value) {
	if (typeof value === "string") return value;
	if (Array.isArray(value)) return value.filter((item) => typeof item === "string").join(" ");
	return "";
}
function asList(value) {
	if (typeof value === "string") return [value];
	if (Array.isArray(value)) return value.filter((item) => typeof item === "string");
	return [];
}
function scopeQuery(scope) {
	if (scope === "todo") return { query: publications.map((pub) => `(${pub.query})`).join(" OR ") };
	const pub = getPublication(scope);
	if (!pub) return { error: "Esa publicación no está en el mostrador." };
	return { query: pub.query };
}
function sortField(sort) {
	if (sort === "oldest") return "date asc";
	if (sort === "popular") return "downloads desc";
	return "date desc";
}
var searchIssues_createServerFn_handler = createServerRpc({
	id: "ee5a46847be61949362bbdacd027c445c6ae421c0383d302b37afbc8d2018201",
	name: "searchIssues",
	filename: "src/lib/archive.functions.ts"
}, (opts) => searchIssues.__executeServer(opts));
var searchIssues = createServerFn({ method: "GET" }).validator((input) => input).handler(searchIssues_createServerFn_handler, async ({ data }) => {
	const scoped = scopeQuery(data.scope);
	if ("error" in scoped) return {
		ok: false,
		message: scoped.error
	};
	const page = Math.min(200, Math.max(1, Math.floor(data.page || 1)));
	const year = cleanSpan(data.year);
	const text = sanitizeText(data.q || "");
	const pub = data.scope === "todo" ? void 0 : getPublication(data.scope);
	const sort = data.sort || (pub && !pub.dated ? "popular" : pub && opensFromTheStart(pub) ? "oldest" : "newest");
	let q = `(${scoped.query}) AND mediatype:texts`;
	if (year) q += ` AND year:${year}`;
	if (text) {
		const words = text.split(/\s+/).filter(Boolean);
		if (words.length) q += ` AND title:(${words.join(" AND ")})`;
	}
	const key = `${q}|${page}|${sort}`;
	const hit = cache.get(key);
	if (hit && Date.now() - hit.at < TTL) return hit.value;
	const params = new URLSearchParams();
	params.set("q", q);
	params.append("fl[]", "identifier");
	params.append("fl[]", "title");
	params.append("fl[]", "date");
	params.append("fl[]", "collection");
	params.set("rows", String(50));
	params.set("page", String(page));
	params.set("output", "json");
	params.append("sort[]", sortField(sort));
	try {
		const response = await fetch(`https://archive.org/advancedsearch.php?${params.toString()}`, {
			headers: {
				Accept: "application/json",
				"User-Agent": "DiariosYRevistas/1.0 (hemeroteca argentina)"
			},
			signal: AbortSignal.timeout(18e3)
		});
		if (!response.ok) return {
			ok: false,
			message: "Archive.org no respondió. Probá de nuevo en un momento."
		};
		const payload = await response.json();
		const docs = payload.response?.docs ?? [];
		const total = payload.response?.numFound ?? 0;
		const seen = /* @__PURE__ */ new Set();
		const items = [];
		for (const doc of docs) {
			const id = asText(doc.identifier);
			if (!id || seen.has(id)) continue;
			seen.add(id);
			const date = asText(doc.date);
			items.push({
				id,
				title: asText(doc.title) || id,
				date: date || void 0,
				collections: asList(doc.collection)
			});
		}
		const value = {
			ok: true,
			total,
			page,
			pages: Math.max(1, Math.ceil(total / 50)),
			items
		};
		cache.set(key, {
			at: Date.now(),
			value
		});
		if (cache.size > 80) {
			const oldest = cache.keys().next().value;
			if (oldest) cache.delete(oldest);
		}
		return value;
	} catch {
		return {
			ok: false,
			message: "No se pudo hablar con Archive.org. La conexión tardó demasiado."
		};
	}
});
var noteCache = /* @__PURE__ */ new Map();
var NOTE_TTL = 6e5;
var NOTE_CHUNK = 10;
function noteParts(scope) {
	if (scope !== "todo") {
		const pub = getPublication(scope);
		if (!pub) return { error: "Esa publicación no está en el mostrador." };
		return [pub.query];
	}
	const terms = [];
	const extras = [];
	for (const pub of publications) {
		const names = collectionNames(pub.query);
		if (names) {
			for (const name of names) terms.push(`collection:${name}`);
			continue;
		}
		if (/^identifier:[A-Za-z0-9_-]+\*$/.test(pub.query)) {
			extras.push(pub.query);
			continue;
		}
		if (/^identifier:[A-Za-z0-9_-]+$/.test(pub.query)) terms.push(pub.query);
	}
	const parts = [];
	for (let index = 0; index < terms.length; index += NOTE_CHUNK) {
		const chunk = terms.slice(index, index + NOTE_CHUNK);
		parts.push(chunk.length === 1 ? chunk[0] : `(${chunk.join(" OR ")})`);
	}
	return [...parts, ...extras];
}
function ftsQuery(part, clause, year = "") {
	return `!L ${/\s/.test(part) && !part.startsWith("(") ? `(${part})` : part} ${clause}${year ? ` AND year:${year}` : ""}`;
}
function firstString(value) {
	if (typeof value === "string") return value;
	if (Array.isArray(value)) for (const item of value) {
		const found = firstString(item);
		if (found) return found;
	}
	return "";
}
function pageNumber(value) {
	const found = [];
	const walk = (current) => {
		if (typeof current === "number" && Number.isFinite(current)) found.push(current);
		else if (Array.isArray(current)) current.forEach(walk);
	};
	walk(value);
	const page = found.find((item) => item >= 0);
	return page == null ? void 0 : Math.floor(page);
}
function excerptFrom(value) {
	const flat = (Array.isArray(value) ? value.filter((item) => typeof item === "string") : typeof value === "string" ? [value] : []).slice(0, 2).join(" … ").replace(/\s+/g, " ").trim();
	if (!flat) return void 0;
	if (flat.length <= 280) return flat;
	let cut = flat.slice(0, 280);
	if (cut.split("{{{").length - 1 > cut.split("}}}").length - 1) cut += "}}}";
	return `${cut.trim()}…`;
}
async function mapPool(items, limit, task) {
	const out = new Array(items.length);
	let cursor = 0;
	const workers = Array.from({ length: Math.min(limit, items.length) }, async () => {
		while (cursor < items.length) {
			const index = cursor;
			cursor += 1;
			out[index] = await task(items[index]);
		}
	});
	await Promise.all(workers);
	return out;
}
var FTS_TIMEOUT = 32e3;
async function fetchNotes(query, from, size, timeout = FTS_TIMEOUT) {
	const started = Date.now();
	const left = () => timeout - (Date.now() - started);
	const attempt = async () => {
		const budget = left();
		if (budget < 200) return null;
		const params = new URLSearchParams();
		params.set("q", query);
		params.set("size", String(size));
		params.set("from", String(from));
		params.set("scroll", "false");
		const response = await fetch(`https://be-api.us.archive.org/ia-pub-fts-api?${params.toString()}`, {
			headers: {
				Accept: "application/json",
				"User-Agent": "DiariosYRevistas/1.0 (hemeroteca argentina)"
			},
			signal: AbortSignal.timeout(budget)
		});
		if (!response.ok) return null;
		const payload = await response.json();
		const rows = payload.hits?.hits ?? [];
		const hits = [];
		for (const row of rows) {
			const fields = row.fields ?? {};
			const id = firstString(fields.identifier);
			if (!id) continue;
			const date = firstString(fields.meta_date);
			const highlight = row.highlight ?? {};
			const page = pageNumber(fields.page_num);
			hits.push({
				score: typeof row._score === "number" ? row._score : 0,
				issue: {
					id,
					title: firstString(fields.meta_title) || id,
					date: date || void 0,
					collections: asList(fields.meta_collection),
					excerpt: excerptFrom(highlight.text),
					page
				}
			});
		}
		const years = [];
		for (const bucket of payload.aggregations?.["top-year"]?.buckets ?? []) {
			const year = Number(bucket.key);
			const count = Number(bucket.doc_count);
			if (year >= 1700 && year <= 2100 && count > 0) years.push({
				year,
				count
			});
		}
		const total = payload.hits?.total ?? hits.length;
		const collections = [];
		for (const bucket of payload.aggregations?.["top-collection"]?.buckets ?? []) {
			const key = String(bucket.key ?? "");
			const count = Number(bucket.doc_count);
			if (key && count > 0) collections.push({
				key,
				count
			});
		}
		return {
			total,
			hits,
			years,
			other: Number(payload.aggregations?.["top-year"]?.sum_other_doc_count) || 0,
			collections
		};
	};
	try {
		const first = await attempt();
		if (first || Date.now() - started >= 2500 || left() < 1e3) return first;
	} catch {
		if (Date.now() - started >= 2500 || left() < 1e3) return null;
	}
	try {
		return await attempt();
	} catch {
		return null;
	}
}
var collectionOwner = /* @__PURE__ */ new Map();
for (const pub of publications) {
	const names = collectionNames(pub.query) ?? [];
	for (const name of names) collectionOwner.set(name.toLowerCase(), pub);
	for (const name of pub.collections) collectionOwner.set(name.toLowerCase(), pub);
}
function stampOf(issue) {
	return dateStamp(issue.date, `${issue.id} ${issue.title}`);
}
async function issuesFromSurveys(surveys, order, limit, clause = "", deadline = Date.now() + 18e3) {
	const withYears = surveys.filter((survey) => survey.years.length);
	const trusted = withYears.filter((survey) => survey.reliable);
	const dated = trusted.length ? trusted : withYears;
	if (!dated.length) return [];
	const listedEdge = (survey) => {
		const years = survey.years.map((bucket) => bucket.year);
		return order === "oldest" ? Math.min(...years) : Math.max(...years);
	};
	const edges = /* @__PURE__ */ new Map();
	for (const survey of dated) if (!survey.other) edges.set(survey.slug, listedEdge(survey));
	const known = [...edges.values()];
	const hidden = dated.filter((survey) => survey.other > 0);
	let hiddenScope = "";
	if (hidden.length) {
		const listed = hidden.map(listedEdge);
		const boundary = known.length ? order === "oldest" ? Math.min(...known) : Math.max(...known) : order === "oldest" ? Math.min(...listed) : Math.max(...listed);
		const span = order === "oldest" ? `[1700 TO ${boundary - 1}]` : `[${boundary + 1} TO 2030]`;
		if (clause && boundary > 1700 && boundary < 2030 && (order === "oldest" && boundary - 1 >= 1700 || order === "newest" && boundary + 1 <= 2030)) {
			const scope = hidden.map((survey) => survey.scope.startsWith("(") ? survey.scope : `(${survey.scope})`).join(" OR ");
			hiddenScope = scope;
			const kept = hidden[0].query.includes(" AND year:") ? hidden[0].query.slice(hidden[0].query.indexOf(" AND year:")) : "";
			const inside = ((await fetchNotes(`${ftsQuery(`(${scope})`, clause, span)}${kept}`, 0, 1, 8e3))?.years ?? []).map((bucket) => bucket.year).filter((year) => order === "oldest" ? year < boundary : year > boundary);
			if (inside.length) {
				const found = order === "oldest" ? Math.min(...inside) : Math.max(...inside);
				edges.set("hidden", found);
			}
		}
	}
	for (const survey of hidden) if (!edges.has(survey.slug)) edges.set(survey.slug, listedEdge(survey));
	const years = /* @__PURE__ */ new Set();
	const hiddenEdge = edges.get("hidden");
	if (hiddenEdge) years.add(hiddenEdge);
	for (const survey of dated) {
		const edge = edges.get(survey.slug) ?? listedEdge(survey);
		years.add(edge);
		for (const bucket of survey.years) years.add(bucket.year);
	}
	const sequence = [...years].sort((a, b) => order === "oldest" ? a - b : b - a);
	const hits = [];
	let fetchedYears = 0;
	const takeYear = async (year) => {
		const due = dated.filter((survey) => {
			const edge = edges.get(survey.slug) ?? listedEdge(survey);
			const listed = survey.years.map((bucket) => bucket.year);
			if (listed.includes(year) || year === edge) return true;
			if (!survey.other) return false;
			if (order === "oldest") return year >= edge && year < Math.min(...listed);
			return year <= edge && year > Math.max(...listed);
		});
		if (due.length) return (await mapPool(due, 4, (survey) => fetchNotes(`${survey.query} AND year:${year}`, 0, 50, 8e3))).flatMap((batch) => batch?.hits ?? []);
		if (year === hiddenEdge && hiddenScope && clause) {
			const kept = hidden[0]?.query.includes(" AND year:") ? hidden[0].query.slice(hidden[0].query.indexOf(" AND year:")) : "";
			return (await fetchNotes(`${ftsQuery(`(${hiddenScope})`, clause, String(year))}${kept}`, 0, 50, 8e3))?.hits ?? [];
		}
		return [];
	};
	for (let index = 0; index < sequence.length && fetchedYears < 8 && Date.now() < deadline; index += 3) {
		const slice = sequence.slice(index, index + 3);
		(await Promise.all(slice.map((year) => takeYear(year)))).forEach((group) => hits.push(...group));
		fetchedYears += slice.length;
		const ranked = hits.map((hit) => stampOf(hit.issue)).filter((stamp) => stamp > 0).sort((a, b) => order === "oldest" ? a - b : b - a);
		if (ranked.length >= limit) {
			const boundary = Math.floor(ranked[limit - 1] / 1e4);
			const last = slice[slice.length - 1];
			if (order === "oldest" ? last > boundary : last < boundary) break;
		}
		if (hits.length > limit * 4) break;
	}
	const seen = /* @__PURE__ */ new Set();
	const items = [];
	for (const row of hits) {
		const key = `${row.issue.id}:${row.issue.page ?? ""}`;
		if (seen.has(key)) continue;
		seen.add(key);
		items.push(row.issue);
	}
	items.sort(compareByOrder(order));
	return items.slice(0, limit);
}
var searchNotes_createServerFn_handler = createServerRpc({
	id: "860b9124b76aaf6dfe69e48a7b2067eca57ea00e8d37ce31c6f60c23a2a54fc8",
	name: "searchNotes",
	filename: "src/lib/archive.functions.ts"
}, (opts) => searchNotes.__executeServer(opts));
var searchNotes = createServerFn({ method: "GET" }).validator((input) => input).handler(searchNotes_createServerFn_handler, async ({ data }) => {
	const clause = noteClause(data.q || "");
	if (!clause) return {
		ok: false,
		message: "Escribí una palabra de al menos dos letras."
	};
	const parts = noteParts(data.scope);
	if ("error" in parts) return {
		ok: false,
		message: parts.error
	};
	if (!parts.length) return {
		ok: false,
		message: "Esa publicación no tiene texto para buscar."
	};
	const page = Math.min(40, Math.max(1, Math.floor(data.page || 1)));
	const year = cleanSpan(data.year);
	const order = data.sort === "newest" || data.sort === "oldest" ? data.sort : "";
	const queries = parts.map((part) => ftsQuery(part, clause, year));
	if (order) {
		const probes = await mapPool(queries, 4, (query) => fetchNotes(query, 0, 1));
		if (probes.every((batch) => batch == null)) return {
			ok: false,
			message: "El índice de texto no contestó. Probá de nuevo en un momento."
		};
		const items = await issuesFromSurveys(parts.flatMap((part, index) => {
			const batch = probes[index];
			if (!batch?.years.length) return [];
			const sample = batch.hits[0]?.issue;
			return [{
				slug: part,
				scope: part,
				query: queries[index],
				count: batch.total,
				years: batch.years,
				other: batch.other || 0,
				reliable: sample ? dateStamp(sample.date, `${sample.id} ${sample.title}`) > 0 : false
			}];
		}), order, page * 50, clause);
		const total = probes.reduce((sum, batch) => sum + (batch?.total ?? 0), 0);
		return {
			ok: true,
			total,
			page,
			pages: Math.max(1, Math.ceil(total / 50)),
			items: items.slice((page - 1) * 50, page * 50)
		};
	}
	const key = `${data.scope}|${clause}|${year}|${page}`;
	const hit = noteCache.get(key);
	if (hit && Date.now() - hit.at < NOTE_TTL) return hit.value;
	const from = (page - 1) * 50;
	const batches = await mapPool(queries, 4, (query) => fetchNotes(query, from, 50));
	if (batches.every((batch) => batch == null)) return {
		ok: false,
		message: "El índice de texto no contestó. Probá de nuevo en un momento."
	};
	const ranked = [];
	let total = 0;
	let failed = 0;
	for (const batch of batches) {
		if (!batch) {
			failed += 1;
			continue;
		}
		total += batch.total;
		ranked.push(...batch.hits);
	}
	ranked.sort((a, b) => b.score - a.score);
	const seen = /* @__PURE__ */ new Set();
	const items = [];
	for (const row of ranked) {
		if (seen.has(row.issue.id)) continue;
		seen.add(row.issue.id);
		items.push(row.issue);
		if (items.length >= 50) break;
	}
	if (order) items.sort(compareByOrder(order));
	const value = {
		ok: true,
		total,
		page,
		pages: Math.max(1, Math.ceil(total / 50)),
		items,
		notice: failed > 0 ? "Una parte del archivo no contestó. Si falta una publicación, buscala desde su ficha." : void 0
	};
	noteCache.set(key, {
		at: Date.now(),
		value
	});
	if (noteCache.size > 40) {
		const oldest = noteCache.keys().next().value;
		if (oldest) noteCache.delete(oldest);
	}
	return value;
});
//#endregion
export { searchIssues_createServerFn_handler, searchNotes_createServerFn_handler };
