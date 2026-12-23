import { n as getAhiraMag, t as ahiraMags } from "./ahira-DaOZw7E_.mjs";
import { T as searchParts, k as yearHit, r as compareByOrder, t as cleanSpan } from "./archive-CEP4cS8h.mjs";
import { existsSync, readFileSync, readdirSync, statSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
//#region node_modules/.nitro/vite/services/ssr/assets/ahira.server-B0LDx_Gd.js
var GROUPS = {
	a: "aáàäâ",
	e: "eéèëê",
	i: "iíìïî",
	o: "oóòöô",
	u: "uúùüû",
	n: "nñ"
};
var diskCache = null;
function fold(value) {
	return value.normalize("NFD").replace(/\p{M}/gu, "").toLowerCase();
}
function pattern(word) {
	return [...word].map((char) => {
		const group = GROUPS[fold(char)];
		if (group) return `[${group}${group.toUpperCase()}]`;
		return char.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
	}).join("");
}
function termsOf(raw) {
	const { phrases, words } = searchParts(raw);
	const terms = [...phrases, ...words];
	return terms.length ? terms : null;
}
function clip(text, terms) {
	const flat = text.replace(/\s+/g, " ").trim();
	if (!flat) return "";
	const at = new RegExp(terms.map(pattern).join("|"), "i").exec(flat)?.index ?? 0;
	const start = Math.max(0, at - 70);
	let slice = flat.slice(start, start + 280);
	if (start > 0) slice = `…${slice}`;
	if (start + 280 < flat.length) slice = `${slice}…`;
	return slice.replace(new RegExp(terms.map(pattern).join("|"), "gi"), "{{{$&}}}");
}
function readDisk() {
	const path = join(process.cwd(), "src/data/ahira-issues.json");
	try {
		const stat = statSync(path);
		if (diskCache && diskCache.mtime === stat.mtimeMs && diskCache.size === stat.size) return diskCache.data;
		const data = JSON.parse(readFileSync(path, "utf8"));
		if (!data || typeof data !== "object" || Array.isArray(data)) return diskCache?.data ?? null;
		diskCache = {
			mtime: stat.mtimeMs,
			size: stat.size,
			data
		};
		return data;
	} catch {
		return diskCache?.data ?? null;
	}
}
async function loadStore() {
	try {
		const mod = await import("./ahira-issues-BoYtZEQK.mjs");
		const data = mod.default ?? mod;
		if (data && typeof data === "object" && !Array.isArray(data)) return data;
	} catch {
		const disk = readDisk();
		if (disk) return disk;
	}
	return {};
}
var textCache = /* @__PURE__ */ new Map();
function textRoot() {
	const beside = join(fileURLToPath(new URL(".", import.meta.url)), "../data/ahira-text");
	if (existsSync(beside)) return beside;
	return join(process.cwd(), "src/data/ahira-text");
}
function readDiskTexts(slug) {
	const found = /* @__PURE__ */ new Map();
	const dir = join(textRoot(), slug);
	if (!existsSync(dir)) return found;
	for (const name of readdirSync(dir)) {
		const match = /^(\d+)\.txt$/.exec(name);
		if (!match) continue;
		try {
			const text = readFileSync(join(dir, name), "utf8");
			if (text.trim()) found.set(Number(match[1]), text);
		} catch {}
	}
	return found;
}
function issueIndex(key, slug) {
	const match = new RegExp(`(?:^|[/:])${slug}[/:](\\d+)\\.txt$`).exec(key);
	return match ? Number(match[1]) : null;
}
async function readBundledTexts(slug) {
	const found = /* @__PURE__ */ new Map();
	try {
		const { useStorage } = await import("../_chunks/storage.mjs");
		for (const base of [
			"",
			"/assets",
			"/assets/ahira-text",
			"assets:ahira-text"
		]) {
			const storage = useStorage(base);
			const mine = (await storage.getKeys()).filter((key) => issueIndex(key, slug) != null);
			for (const key of mine) {
				const index = issueIndex(key, slug);
				if (index == null || found.has(index)) continue;
				const text = await storage.getItem(key);
				if (typeof text === "string" && text.trim()) found.set(index, text);
			}
			if (found.size > 0) return found;
		}
	} catch (error) {
		console.error("[ahira] no se pudieron leer los PDF empaquetados", error);
	}
	return found;
}
async function magazineText(slug) {
	const cached = textCache.get(slug);
	if (cached && cached.size > 0) return cached;
	const bundled = await readBundledTexts(slug);
	const found = bundled.size > 0 ? bundled : readDiskTexts(slug);
	if (found.size > 0) textCache.set(slug, found);
	return found;
}
function yearText(row) {
	const year = String(row.y ?? "");
	return /^(18|19|20)\d{2}$/.test(year) ? year : "";
}
function monthNumber(row) {
	const month = Number(row.m);
	return month >= 1 && month <= 12 ? month : 0;
}
function dateOf(row) {
	const year = yearText(row);
	if (!year) return void 0;
	const month = monthNumber(row);
	if (month) return `${year}-${String(month).padStart(2, "0")}`;
	return year;
}
async function collectAhira(query) {
	const year = cleanSpan(query.year);
	const terms = termsOf(query.q || "");
	const only = query.slug?.trim() || "";
	const store = await loadStore();
	const mags = only ? ahiraMags.filter((mag) => mag.slug === only) : ahiraMags;
	const loaded = ahiraMags.filter((mag) => (store[mag.slug]?.length ?? 0) > 0).length;
	const notice = !only && loaded < ahiraMags.length ? `El índice de Ahira va por ${loaded} de ${ahiraMags.length} revistas. Las que faltan se están sumando.` : void 0;
	const issues = [];
	const facets = [];
	for (const mag of mags) {
		if (query.deadline && Date.now() > query.deadline) break;
		await new Promise((resolve) => setTimeout(resolve, 0));
		const rows = store[mag.slug] ?? [];
		let count = 0;
		const texts = terms ? await magazineText(mag.slug) : /* @__PURE__ */ new Map();
		rows.forEach((row, index) => {
			if (!yearHit(yearText(row), year)) return;
			const title = (row.t || mag.name).trim();
			const sumario = row.s || "";
			const body = texts.get(index) || "";
			if (terms) {
				const hay = fold(`${title}\n${row.d || ""}\n${sumario}\n${body}`).replace(/\s+/g, " ");
				if (!terms.every((term) => hay.includes(fold(term).replace(/\s+/g, " ")))) return;
			}
			const excerpt = terms ? clip(body || sumario || `${row.d || ""} ${title}`, terms) : void 0;
			count += 1;
			issues.push({
				id: `ahira:${mag.slug}:${index}`,
				title,
				date: dateOf(row),
				collections: [],
				excerpt: excerpt || void 0,
				image: row.img || mag.cover || void 0,
				pdf: row.pdf || void 0,
				href: row.url || void 0,
				pubName: mag.name,
				pubSlug: `ahira:${mag.slug}`
			});
		});
		if (count) facets.push({
			id: `ahira:${mag.slug}`,
			name: mag.name,
			count
		});
	}
	return {
		issues,
		facets,
		notice
	};
}
async function searchAhiraIssues(query) {
	const slug = query.slug?.trim() || "";
	if (slug && !getAhiraMag(slug)) return {
		ok: false,
		message: "Esa revista no está en el mostrador."
	};
	const page = Math.min(200, Math.max(1, Math.floor(query.page || 1)));
	const collected = await collectAhira({
		...query,
		slug
	});
	const order = query.sort === "oldest" || query.sort === "type" || query.sort === "newest" ? query.sort : "oldest";
	const mine = (slug ? collected.issues.filter((issue) => issue.pubSlug === `ahira:${slug}`) : collected.issues).slice();
	mine.sort(compareByOrder(order));
	const start = (page - 1) * 50;
	return {
		ok: true,
		total: mine.length,
		page,
		pages: Math.max(1, Math.ceil(mine.length / 50)),
		items: mine.slice(start, start + 50),
		notice: collected.notice
	};
}
//#endregion
export { collectAhira, searchAhiraIssues };
