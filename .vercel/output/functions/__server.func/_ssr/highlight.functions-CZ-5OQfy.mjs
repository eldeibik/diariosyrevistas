import { t as createServerFn } from "./ssr.mjs";
import { t as createServerRpc } from "./createServerRpc-A6pJPYTF.mjs";
//#region node_modules/.nitro/vite/services/ssr/assets/highlight.functions-CZ-5OQfy.js
var cache = /* @__PURE__ */ new Map();
var TTL = 6e5;
function safeId(id) {
	return /^[A-Za-z0-9][A-Za-z0-9_.-]{0,160}$/.test(id) ? id : "";
}
function wordsOf(excerpt) {
	return excerpt.replace(/\{\{\{|\}\}\}/g, " ").toLowerCase().split(/[^\p{L}\p{N}]+/u).filter((word) => word.length > 3).slice(0, 10);
}
function choose(matches, excerpt) {
	const words = wordsOf(excerpt);
	let best;
	let score = -1;
	for (const match of matches) {
		const hay = (match.text || "").replace(/<[^>]+>/g, "").toLowerCase();
		const next = words.reduce((count, word) => count + (hay.includes(word) ? 1 : 0), 0);
		if (next > score) {
			best = match;
			score = next;
		}
	}
	return best;
}
function pageOf(value) {
	const page = typeof value === "number" ? value : typeof value === "string" ? Number(value) : NaN;
	if (!Number.isFinite(page) || page < 0 || page > 5e3) return void 0;
	return Math.floor(page);
}
function rects(part) {
	const width = part.page_width;
	const height = part.page_height;
	if (!width || !height || pageOf(part.page) == null) return [];
	const boxes = [];
	for (const box of part.boxes || []) {
		if (box.l == null || box.t == null || box.r == null || box.b == null) continue;
		const w = (box.r - box.l) / width;
		const h = (box.b - box.t) / height;
		if (w <= 0 || h <= 0 || w > .9 || h > .5) continue;
		boxes.push({
			x: box.l / width,
			y: box.t / height,
			w,
			h
		});
	}
	return boxes;
}
var locateWord_createServerFn_handler = createServerRpc({
	id: "ad985a49ee4b4e7e39c3ad693db12c94d4353648491f968c0162342d0477e7f8",
	name: "locateWord",
	filename: "src/lib/highlight.functions.ts"
}, (opts) => locateWord.__executeServer(opts));
var locateWord = createServerFn({ method: "GET" }).validator((input) => ({
	id: safeId(String(input?.id || "")),
	q: String(input?.q || "").replace(/\//g, " ").replace(/\s+/g, " ").trim().slice(0, 80),
	excerpt: String(input?.excerpt || "").slice(0, 400)
})).handler(locateWord_createServerFn_handler, async ({ data }) => {
	if (!data.id || data.q.length < 2) return { ok: false };
	const key = `${data.id}|${data.q}|${data.excerpt}`;
	const hit = cache.get(key);
	if (hit && Date.now() - hit.at < TTL) return hit.value;
	const value = await findSpot(data.id, data.q, data.excerpt);
	cache.set(key, {
		at: Date.now(),
		value
	});
	if (cache.size > 40) {
		const oldest = cache.keys().next().value;
		if (oldest) cache.delete(oldest);
	}
	return value;
});
async function findSpot(id, query, excerpt) {
	try {
		const metaResponse = await fetch(`https://archive.org/metadata/${encodeURIComponent(id)}`, {
			headers: {
				Accept: "application/json",
				"User-Agent": "DiariosYRevistas/1.0 (hemeroteca argentina)"
			},
			signal: AbortSignal.timeout(12e3)
		});
		if (!metaResponse.ok) return { ok: false };
		const meta = await metaResponse.json();
		const server = meta.d1 || meta.server || "";
		const dir = meta.dir || "";
		if (!/^[a-z0-9.-]+\.archive\.org$/i.test(server) || !dir.startsWith("/")) return { ok: false };
		const inside = new URL(`https://${server}/fulltext/inside.php`);
		inside.searchParams.set("item_id", id);
		inside.searchParams.set("doc", id);
		inside.searchParams.set("path", dir);
		inside.searchParams.set("q", query);
		const response = await fetch(inside, {
			headers: {
				Accept: "application/json",
				"User-Agent": "DiariosYRevistas/1.0 (hemeroteca argentina)"
			},
			signal: AbortSignal.timeout(15e3)
		});
		if (!response.ok) return { ok: false };
		const matches = (await response.json()).matches || [];
		const chosen = choose(matches, excerpt);
		const paragraph = chosen?.par?.find((part) => rects(part).length > 0);
		const page = pageOf(paragraph?.page);
		if (page == null) return { ok: false };
		const primary = (chosen?.par || []).filter((part) => pageOf(part.page) === page).flatMap(rects);
		const rest = [];
		for (const match of matches) {
			if (match === chosen) continue;
			for (const part of match.par || []) {
				if (pageOf(part.page) !== page) continue;
				rest.push(...rects(part));
			}
		}
		const boxes = [...primary, ...rest].slice(0, 40);
		if (!boxes.length) return { ok: false };
		const counted = Number(meta.metadata?.imagecount);
		const pages = Number.isFinite(counted) && counted > 0 ? Math.min(5e3, Math.floor(counted)) : page + 1;
		const prefix = `https://${server}/BookReader/BookReaderImages.php?zip=${dir}/${id}_jp2.zip&file=${id}_jp2/${id}_`;
		const suffix = `.jp2&id=${encodeURIComponent(id)}&scale=1&rotate=0`;
		return {
			ok: true,
			image: `${prefix}${String(page).padStart(4, "0")}${suffix}`,
			boxes,
			page,
			pages: Math.max(pages, page + 1),
			prefix,
			suffix
		};
	} catch {
		return { ok: false };
	}
}
//#endregion
export { locateWord_createServerFn_handler };
