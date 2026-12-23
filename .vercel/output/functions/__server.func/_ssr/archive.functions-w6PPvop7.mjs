import { n as TSS_SERVER_FUNCTION, r as getServerFnById, t as createServerFn } from "./ssr.mjs";
import { a as dateStamp, d as getPublication, n as collectionNames, r as compareByOrder, y as publications } from "./archive-CEP4cS8h.mjs";
//#region node_modules/.nitro/vite/services/ssr/assets/archive.functions-w6PPvop7.js
var createSsrRpc = (functionId) => {
	const url = "/_serverFn/" + functionId;
	const serverFnMeta = { id: functionId };
	const fn = async (...args) => {
		return (await getServerFnById(functionId, { origin: "server" }))(...args);
	};
	return Object.assign(fn, {
		url,
		serverFnMeta,
		[TSS_SERVER_FUNCTION]: true
	});
};
var searchAhira = createServerFn({ method: "GET" }).validator((input) => input).handler(createSsrRpc("052275cd7811bcf48c7fb70a25fd2c1b6e444a7b84d2b85e2301ada73a30f038"));
function asList(value) {
	if (typeof value === "string") return [value];
	if (Array.isArray(value)) return value.filter((item) => typeof item === "string");
	return [];
}
var searchIssues = createServerFn({ method: "GET" }).validator((input) => input).handler(createSsrRpc("ee5a46847be61949362bbdacd027c445c6ae421c0383d302b37afbc8d2018201"));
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
async function pressWordSearch(clause, year = "", withHits = true) {
	const parts = noteParts("todo");
	if ("error" in parts || !parts.length) return {
		hits: [],
		failed: 0,
		parts: 0,
		total: 0,
		sources: [],
		surveys: []
	};
	const settled = await Promise.allSettled(parts.map((part) => fetchNotes(ftsQuery(part, clause, year), 0, withHits ? 50 : 1, 12e3)));
	const hits = [];
	const sources = [];
	const surveys = [];
	const seen = /* @__PURE__ */ new Set();
	let failed = 0;
	let total = 0;
	settled.forEach((row, index) => {
		const query = ftsQuery(parts[index], clause, year);
		const batch = row.status === "fulfilled" ? row.value : null;
		if (!batch) {
			failed += 1;
			sources.push({
				query,
				total: 0,
				fetched: 0,
				hits: [],
				failed: true,
				years: [],
				other: 0
			});
			return;
		}
		sources.push({
			query,
			total: batch.total,
			fetched: batch.hits.length,
			hits: batch.hits,
			failed: false,
			years: batch.years,
			other: batch.other || 0
		});
		total += batch.total;
		for (const bucket of batch.collections ?? []) {
			const pub = collectionOwner.get(bucket.key.toLowerCase());
			if (!pub) continue;
			const existing = surveys.find((survey) => survey.slug === pub.slug);
			if (existing) existing.count += bucket.count;
			else surveys.push({
				slug: pub.slug,
				scope: pub.query,
				query,
				count: bucket.count,
				years: [],
				other: 0,
				reliable: false
			});
		}
		for (const hit of batch.hits) {
			if (seen.has(hit.issue.id)) continue;
			seen.add(hit.issue.id);
			hits.push(hit);
		}
	});
	return {
		hits,
		failed,
		parts: parts.length,
		total,
		sources,
		surveys
	};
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
var searchNotes = createServerFn({ method: "GET" }).validator((input) => input).handler(createSsrRpc("860b9124b76aaf6dfe69e48a7b2067eca57ea00e8d37ce31c6f60c23a2a54fc8"));
//#endregion
export { searchIssues as a, searchAhira as i, issuesFromSurveys as n, searchNotes as o, pressWordSearch as r, createSsrRpc as t };
