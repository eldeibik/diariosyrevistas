import { i as __toESM } from "../_runtime.mjs";
import { C as require_jsx_runtime, tt as require_react } from "../_libs/@tanstack/react-router+[...].mjs";
import { t as createServerFn } from "./ssr.mjs";
import { t as createSsrRpc } from "./archive.functions-w6PPvop7.mjs";
import { t as Cover } from "./cover-DG8weNK8.mjs";
//#region node_modules/.nitro/vite/services/ssr/assets/iai-hits-ZxGe2brI.js
var import_react = /* @__PURE__ */ __toESM(require_react());
var import_jsx_runtime = require_jsx_runtime();
var searchIai = createServerFn({ method: "GET" }).validator((input) => ({
	q: typeof input?.q === "string" ? input.q.slice(0, 80) : "",
	pi: typeof input?.pi === "string" ? input.pi.slice(0, 32) : ""
})).handler(createSsrRpc("f684613d8ce1c4a8fa3c292d520be1c9bb1c50bd0e637b91684a55a85f332e7b"));
function IaiHits({ q, pi = "", heading = "Ibero-Amerikanisches Institut" }) {
	const query = q.trim();
	const [state, setState] = (0, import_react.useState)(null);
	const active = state && state.q === query && state.pi === pi ? state : null;
	(0, import_react.useEffect)(() => {
		if (query.length < 2) return;
		let live = true;
		setState({
			q: query,
			pi,
			status: "loading"
		});
		searchIai({ data: {
			q: query,
			pi
		} }).then((result) => {
			if (live) setState({
				q: query,
				pi,
				status: "ready",
				result
			});
		}).catch(() => {
			if (live) setState({
				q: query,
				pi,
				status: "ready",
				result: { ok: false }
			});
		});
		return () => {
			live = false;
		};
	}, [query, pi]);
	if (query.length < 2) return null;
	if (!active || active.status !== "ready" || !active.result) return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("section", {
		className: "mt-6",
		children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h2", {
			className: "nameplate text-xl",
			children: heading
		}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
			className: "mt-2 text-sm text-muted",
			children: "Buscando en el IAI…"
		})]
	});
	if (!active.result.ok) return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("section", {
		className: "mt-6",
		children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h2", {
			className: "nameplate text-xl",
			children: heading
		}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
			className: "mt-2 text-sm text-muted",
			children: "IAI no respondió"
		})]
	});
	if (!active.result.items.length) return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("section", {
		className: "mt-6",
		children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h2", {
			className: "nameplate text-xl",
			children: heading
		}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
			className: "mt-2 text-sm text-muted",
			children: "Nada en el IAI con esa palabra."
		})]
	});
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("section", {
		className: "mt-6",
		children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h2", {
			className: "nameplate text-xl",
			children: heading
		}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("ul", {
			className: "mt-3 grid gap-3 sm:grid-cols-2",
			children: active.result.items.map((item) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)("li", { children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("a", {
				href: item.link,
				target: "_blank",
				rel: "noreferrer",
				className: "flex min-w-0 gap-3 border border-ink/15 bg-sheet p-2 transition-transform duration-200 ease-out hover:-translate-y-0.5 active:scale-[0.96]",
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
					className: "h-24 w-16 shrink-0 overflow-hidden border border-rule bg-paper",
					children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Cover, {
						id: "",
						src: item.image,
						alt: "",
						initial: item.magazine,
						whenVisible: true,
						className: "h-full w-full object-cover object-top"
					})
				}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
					className: "min-w-0",
					children: [
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
							className: "block text-xs tracking-widest text-stamp uppercase",
							children: item.magazine
						}),
						item.issue || item.page ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
							className: "mt-1 block text-xs text-muted",
							children: [item.issue, item.page ? `pág. ${item.page}` : ""].filter(Boolean).join(", ")
						}) : null,
						item.article ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
							className: "nameplate mt-1 block text-lg leading-tight",
							children: item.article
						}) : null,
						item.author ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
							className: "mt-1 block text-xs text-muted",
							children: item.author
						}) : null
					]
				})]
			}) }, item.link))
		})]
	});
}
//#endregion
export { IaiHits as t };
