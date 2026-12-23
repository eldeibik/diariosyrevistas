import { C as require_jsx_runtime, b as Link } from "../_libs/@tanstack/react-router+[...].mjs";
import { t as Cover } from "./cover-DG8weNK8.mjs";
//#region node_modules/.nitro/vite/services/ssr/assets/ahira-card-ENCR4qYK.js
var import_jsx_runtime = require_jsx_runtime();
function AhiraCard({ mag, year = "", compact = false }) {
	if (compact) return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Link, {
		to: "/ahira/$slug",
		params: { slug: mag.slug },
		search: {
			q: "",
			year,
			page: 1,
			item: ""
		},
		className: "shelf-card group flex min-w-0 flex-col border border-ink/15 bg-sheet p-1.5 transition-transform duration-200 ease-out hover:-translate-y-0.5 active:scale-[0.96]",
		children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
			className: "h-16 overflow-hidden border border-rule bg-paper",
			children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Cover, {
				id: "",
				src: mag.cover,
				alt: "",
				initial: mag.name,
				whenVisible: true,
				className: "h-full w-full object-cover object-top"
			})
		}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("h2", {
			className: "nameplate mt-1 line-clamp-2 text-sm leading-tight",
			children: mag.name
		})]
	});
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Link, {
		to: "/ahira/$slug",
		params: { slug: mag.slug },
		search: {
			q: "",
			year,
			page: 1,
			item: ""
		},
		className: "shelf-card shelf-card-tall group flex min-w-0 flex-col border border-ink/15 bg-sheet p-3 transition-transform duration-200 ease-out hover:-translate-y-0.5 active:scale-[0.96]",
		children: [
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
				className: "aspect-3/4 overflow-hidden border border-rule bg-paper",
				children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Cover, {
					id: "",
					src: mag.cover,
					alt: `Tapa de ${mag.name}`,
					initial: mag.name,
					whenVisible: true,
					className: "h-full w-full object-cover object-top"
				})
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
				className: "mt-3 text-xs tracking-widest text-muted uppercase",
				children: "Ahira"
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h2", {
				className: "nameplate mt-1 text-2xl text-balance wrap-break-word",
				children: mag.name
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
				className: "text-xs text-muted",
				children: mag.years
			})
		]
	});
}
//#endregion
export { AhiraCard as t };
