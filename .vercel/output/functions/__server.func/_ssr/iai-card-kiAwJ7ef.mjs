import { C as require_jsx_runtime, b as Link } from "../_libs/@tanstack/react-router+[...].mjs";
import { a as iaiDest, r as iaiCountLabel } from "./iai-DaEKaBU3.mjs";
import { t as Cover } from "./cover-DG8weNK8.mjs";
//#region node_modules/.nitro/vite/services/ssr/assets/iai-card-kiAwJ7ef.js
var import_jsx_runtime = require_jsx_runtime();
var pubSearch = {
	q: "",
	nota: "",
	year: "",
	page: 1,
	sort: "",
	item: ""
};
var magSearch = {
	q: "",
	year: "",
	page: 1,
	item: ""
};
function IaiCard({ title, compact = false }) {
	const dest = iaiDest(title);
	const className = compact ? "shelf-card group flex min-w-0 flex-col border border-ink/15 bg-sheet p-1.5 transition-transform duration-200 ease-out hover:-translate-y-0.5 active:scale-[0.96]" : "shelf-card shelf-card-tall group flex min-w-0 flex-col border border-ink/15 bg-sheet p-3 transition-transform duration-200 ease-out hover:-translate-y-0.5 active:scale-[0.96]";
	const inner = compact ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(import_jsx_runtime.Fragment, { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
		className: "h-16 overflow-hidden border border-rule bg-paper",
		children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Cover, {
			id: "",
			src: title.portada,
			alt: "",
			initial: title.titulo,
			whenVisible: true,
			className: "h-full w-full object-cover object-top"
		})
	}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("h2", {
		className: "nameplate mt-1 line-clamp-2 text-sm leading-tight",
		children: title.titulo
	})] }) : /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(import_jsx_runtime.Fragment, { children: [
		/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
			className: "aspect-3/4 overflow-hidden border border-rule bg-paper",
			children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Cover, {
				id: "",
				src: title.portada,
				alt: `Tapa de ${title.titulo}`,
				initial: title.titulo,
				whenVisible: true,
				className: "h-full w-full object-cover object-top"
			})
		}),
		/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
			className: "mt-3 text-xs tracking-widest text-muted uppercase",
			children: title.lugar || "IAI"
		}),
		/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h2", {
			className: "nameplate mt-1 text-2xl text-balance wrap-break-word",
			children: title.titulo
		}),
		title.subtitulo ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
			className: "text-xs text-muted",
			children: title.subtitulo
		}) : null,
		/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
			className: "mt-1 text-xs text-muted",
			children: title.anios || "Sin fecha"
		}),
		/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
			className: "text-xs text-muted",
			children: iaiCountLabel(title.numeros)
		}),
		dest.kind !== "self" ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
			className: "text-xs text-stamp",
			children: "Ya está en el sitio"
		}) : null
	] });
	if (dest.kind === "p") return /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Link, {
		to: "/p/$slug",
		params: { slug: dest.slug },
		search: pubSearch,
		className,
		children: inner
	});
	if (dest.kind === "ahira") return /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Link, {
		to: "/ahira/$slug",
		params: { slug: dest.slug },
		search: magSearch,
		className,
		children: inner
	});
	if (dest.kind === "mapa") return /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Link, {
		to: "/mapa",
		className,
		children: inner
	});
	return /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Link, {
		to: "/iai/$slug",
		params: { slug: title.slug },
		search: { q: "" },
		className,
		children: inner
	});
}
//#endregion
export { IaiCard as t };
