import { i as __toESM } from "../_runtime.mjs";
import { C as require_jsx_runtime, b as Link, tt as require_react } from "../_libs/@tanstack/react-router+[...].mjs";
import { o as detailsUrl, u as formatIssueDate } from "./archive-CEP4cS8h.mjs";
import { l as readSaved, s as TopBar, u as toggleSaved } from "./router-Dhf7hFSE.mjs";
import { t as Cover } from "./cover-DG8weNK8.mjs";
//#region node_modules/.nitro/vite/services/ssr/assets/guardados-DNxPJ_wa.js
var import_react = /* @__PURE__ */ __toESM(require_react());
var import_jsx_runtime = require_jsx_runtime();
function SavedPage() {
	const [items, setItems] = (0, import_react.useState)(null);
	(0, import_react.useEffect)(() => {
		setItems(readSaved());
	}, []);
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
		className: "min-h-screen",
		children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(TopBar, {}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("main", {
			className: "mx-auto max-w-6xl px-4 pb-16",
			children: [
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Link, {
					to: "/",
					className: "mt-4 inline-flex min-h-11 items-center text-sm text-muted",
					children: "Volver al mostrador"
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h1", {
					className: "nameplate mt-2 text-5xl",
					children: "Guardados"
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
					className: "mt-3 max-w-xl text-sm text-muted",
					children: "Quedan en este navegador. No hace falta una cuenta."
				}),
				items === null ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
					className: "mt-8 text-sm text-muted",
					children: "Abriendo la pila…"
				}) : items.length === 0 ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
					className: "mt-8 text-sm text-muted",
					children: "Todavía no guardaste ningún ejemplar."
				}) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)("ul", {
					className: "mt-6 grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4",
					children: items.map((item) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("li", {
						className: "border border-ink/15 bg-sheet p-2",
						children: [
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("a", {
								href: item.href || detailsUrl(item.id),
								target: "_blank",
								rel: "noreferrer",
								className: "block",
								children: [
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
										className: "aspect-3/4 overflow-hidden border border-rule bg-paper",
										children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Cover, {
											id: item.image ? "" : item.id,
											src: item.image,
											alt: item.title,
											initial: item.pubName,
											className: "h-full w-full object-cover object-top"
										})
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
										className: "nameplate mt-2 block text-lg leading-tight",
										children: formatIssueDate(void 0, item.title)
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
										className: "mt-1 block text-xs text-muted",
										children: item.pubName
									})
								]
							}),
							item.slug.startsWith("ahira:") ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Link, {
								to: "/ahira/$slug",
								params: { slug: item.slug.slice(6) },
								search: {
									q: "",
									year: "",
									page: 1,
									item: item.id
								},
								className: "mt-2 inline-flex min-h-11 items-center text-sm text-stamp",
								children: "Abrir la publicación"
							}) : item.slug ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Link, {
								to: "/p/$slug",
								params: { slug: item.slug },
								search: {
									q: "",
									nota: "",
									year: "",
									page: 1,
									sort: "",
									item: item.id
								},
								className: "mt-2 inline-flex min-h-11 items-center text-sm text-stamp",
								children: "Abrir la publicación"
							}) : null,
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
								type: "button",
								className: "block min-h-11 text-sm text-muted",
								onClick: () => setItems(toggleSaved(item)),
								children: "Quitar"
							})
						]
					}, item.id))
				})
			]
		})]
	});
}
//#endregion
export { SavedPage as component };
