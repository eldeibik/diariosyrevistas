import { C as require_jsx_runtime, b as Link } from "../_libs/@tanstack/react-router+[...].mjs";
import { l as formatCount } from "./archive-CEP4cS8h.mjs";
import { t as Cover } from "./cover-DG8weNK8.mjs";
//#region node_modules/.nitro/vite/services/ssr/assets/pub-card-DCg5ke9d.js
var import_jsx_runtime = require_jsx_runtime();
function PubCard({ pub, compact = false }) {
	if (compact) return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Link, {
		to: "/p/$slug",
		params: { slug: pub.slug },
		search: {
			q: "",
			nota: "",
			year: "",
			page: 1,
			sort: "",
			item: ""
		},
		className: "shelf-card group flex min-w-0 flex-col border border-ink/15 bg-sheet p-1.5 transition-transform duration-200 ease-out hover:-translate-y-0.5 active:scale-[0.96]",
		children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
			className: "h-16 overflow-hidden border border-rule bg-paper",
			children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Cover, {
				id: pub.cover,
				alt: "",
				initial: pub.masthead,
				whenVisible: true,
				className: "h-full w-full object-cover object-top"
			})
		}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("h2", {
			className: "nameplate mt-1 line-clamp-2 text-sm leading-tight",
			children: pub.masthead
		})]
	});
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Link, {
		to: "/p/$slug",
		params: { slug: pub.slug },
		search: {
			q: "",
			nota: "",
			year: "",
			page: 1,
			sort: "",
			item: ""
		},
		className: "group flex flex-col border border-ink/15 bg-sheet p-3 transition-transform duration-200 ease-out hover:-translate-y-0.5 active:scale-[0.96]",
		children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
			className: "aspect-video overflow-hidden border border-rule bg-paper sm:aspect-3/4",
			children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Cover, {
				id: pub.cover,
				alt: `Tapa de ${pub.name}`,
				initial: pub.masthead,
				className: "h-full w-full object-cover object-top"
			})
		}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
			className: "mt-3 min-w-0",
			children: [
				/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "flex items-start justify-between gap-2",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
						className: "text-xs tracking-widest text-muted uppercase",
						children: pub.city
					}), pub.badge ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
						className: "shrink-0 bg-stamp/10 px-1.5 py-0.5 text-xs text-stamp",
						children: pub.badge
					}) : null]
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h2", {
					className: "nameplate mt-1 text-2xl text-balance",
					children: pub.masthead
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
					className: "text-xs text-muted",
					children: [
						pub.years,
						" · ",
						pub.rhythm
					]
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
					className: "mt-2 text-sm",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
						className: "nameplate text-lg",
						children: formatCount(pub.editions)
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
						className: "text-muted",
						children: " ediciones"
					})]
				})
			]
		})]
	});
}
//#endregion
export { PubCard as t };
