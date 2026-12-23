import { c as iaiTitles, n as getIaiByPi } from "./iai-DaEKaBU3.mjs";
//#region node_modules/.nitro/vite/services/ssr/assets/iai.server-3jDYUB2v.js
var TTL = 864e5;
var RSS = "https://digital.iai.spk-berlin.de/viewer/api/v1/records/rss/channel.json";
var ALL_PI = iaiTitles.map((title) => title.pi).join(" ");
var cache = /* @__PURE__ */ new Map();
var inflight = /* @__PURE__ */ new Map();
var parents = /* @__PURE__ */ new Map();
function phraseOf(q) {
	return q.replace(/["“”«»\\]/g, " ").replace(/\s+/g, " ").trim().slice(0, 80);
}
function decode(text) {
	return text.replace(/&/g, "&").replace(/"/g, "\"").replace(/&#39;|'/g, "'").replace(/</g, "<").replace(/>/g, ">");
}
function authorOf(value) {
	if (typeof value === "string") return decode(value).trim();
	if (Array.isArray(value)) return value.filter((item) => typeof item === "string").map((item) => decode(item)).join(", ");
	return "";
}
function parseItem(raw) {
	if (!raw || typeof raw !== "object") return null;
	const item = raw;
	const link = typeof item.link === "string" ? item.link : "";
	if (!link.startsWith("https://digital.iai.spk-berlin.de/")) return null;
	const title = typeof item.title === "string" ? decode(item.title).replace(/\s+/g, " ").trim() : "";
	const cut = title.indexOf(";");
	const issue = (cut === -1 ? title : title.slice(0, cut)).trim().replace("=", " = ");
	const article = cut === -1 ? "" : title.slice(cut + 1).trim();
	const image = typeof item.description?.image === "string" ? item.description.image : "";
	const page = /\/viewer\/image\/[^/]+\/(\d+)\//.exec(link)?.[1] ?? "";
	return {
		magazine: "IAI",
		slug: "",
		issue,
		article,
		author: authorOf(item.creator),
		image,
		link,
		page
	};
}
function recordId(link) {
	return /\/viewer\/image\/([^/]+)\//.exec(link)?.[1] ?? "";
}
async function parentOf(id, signal) {
	if (parents.has(id)) return parents.get(id) ?? null;
	const response = await fetch(`https://digital.iai.spk-berlin.de/viewer/api/v1/records/${encodeURIComponent(id)}/manifest`, {
		signal,
		headers: { Accept: "application/json" }
	});
	if (!response.ok || !response.body) {
		parents.set(id, null);
		return null;
	}
	const reader = response.body.getReader();
	const decoder = new TextDecoder();
	let text = "";
	let pi = null;
	try {
		while (text.length < 65536) {
			const step = await reader.read();
			if (step.done) break;
			text += decoder.decode(step.value, { stream: true });
			const found = /"within"\s*:\s*"https:\/\/digital\.iai\.spk-berlin\.de\/viewer\/api\/v1\/records\/([0-9A-Za-z]+)\/manifest/.exec(text);
			if (found) {
				pi = found[1];
				break;
			}
		}
	} finally {
		await reader.cancel().catch(() => {});
	}
	parents.set(id, pi);
	return pi;
}
async function nameHits(items, signal, scoped) {
	if (scoped) {
		const title = getIaiByPi(scoped);
		for (const item of items) {
			item.magazine = title?.titulo || "IAI";
			item.slug = title?.slug || "";
		}
		return;
	}
	const ids = [...new Set(items.map((item) => recordId(item.link)).filter(Boolean))];
	for (let index = 0; index < ids.length; index += 6) {
		if (signal.aborted) break;
		await Promise.all(ids.slice(index, index + 6).map(async (id) => {
			try {
				await parentOf(id, signal);
			} catch {
				if (!parents.has(id) && !signal.aborted) parents.set(id, null);
			}
		}));
	}
	for (const item of items) {
		const pi = parents.get(recordId(item.link));
		const title = pi ? getIaiByPi(pi) : void 0;
		item.magazine = title?.titulo || "IAI";
		item.slug = title?.slug || "";
	}
}
async function fetchRss(q, pi, signal) {
	const query = `+"${q}" +PI_ANCHOR:(${pi ? pi : ALL_PI})`;
	const url = `${RSS}?query=${encodeURIComponent(query)}&max=50`;
	const response = await fetch(url, {
		signal,
		headers: {
			Accept: "application/json",
			"User-Agent": "DiariosYRevistas/1.0"
		}
	});
	if (!response.ok) throw new Error(`IAI ${response.status}`);
	const data = await response.json();
	if (!Array.isArray(data.items)) throw new Error("IAI sin items");
	return data.items.map(parseItem).filter((item) => item !== null);
}
async function searchIaiRecords(input) {
	const q = phraseOf(input.q);
	if (q.length < 2) return {
		ok: true,
		items: []
	};
	const pi = input.pi.trim();
	if (pi && !getIaiByPi(pi)) return {
		ok: true,
		items: []
	};
	const key = `${q.toLowerCase()}|${pi}`;
	const saved = cache.get(key);
	if (saved && Date.now() - saved.at < TTL) return {
		ok: true,
		items: saved.items
	};
	const running = inflight.get(key);
	if (running) try {
		return {
			ok: true,
			items: await running
		};
	} catch {
		return { ok: false };
	}
	const controller = new AbortController();
	const timer = setTimeout(() => controller.abort(), 6e3);
	const job = (async () => {
		const items = await fetchRss(q, pi, controller.signal);
		clearTimeout(timer);
		const names = new AbortController();
		const nameTimer = setTimeout(() => names.abort(), 6e3);
		try {
			await nameHits(items, names.signal, pi || void 0);
		} finally {
			clearTimeout(nameTimer);
		}
		if (!(names.signal.aborted && items.some((item) => item.magazine === "IAI" && recordId(item.link)))) cache.set(key, {
			at: Date.now(),
			items
		});
		return items;
	})().finally(() => {
		clearTimeout(timer);
		inflight.delete(key);
	});
	inflight.set(key, job);
	try {
		return {
			ok: true,
			items: await job
		};
	} catch {
		return { ok: false };
	}
}
//#endregion
export { searchIaiRecords };
