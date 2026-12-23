import { i as __toESM } from "../_runtime.mjs";
import { C as require_jsx_runtime, b as Link, tt as require_react } from "../_libs/@tanstack/react-router+[...].mjs";
import { f as norm } from "./archive-CEP4cS8h.mjs";
import { c as iaiTitles } from "./iai-DaEKaBU3.mjs";
import { s as TopBar } from "./router-Dhf7hFSE.mjs";
import { n as pressMap, t as mapOnly } from "./prensa-mapa-CHBcaGhD.mjs";
//#region node_modules/.nitro/vite/services/ssr/assets/mapa-D6hehG89.js
var import_react = /* @__PURE__ */ __toESM(require_react());
var import_jsx_runtime = require_jsx_runtime();
function hereHref(here) {
	if (here.startsWith("p:")) return {
		to: "/p/$slug",
		slug: here.slice(2)
	};
	if (here.startsWith("ahira:")) return {
		to: "/ahira/$slug",
		slug: here.slice(6)
	};
	return null;
}
function PressMap() {
	const [q, setQ] = (0, import_react.useState)("");
	const needle = norm(q.trim());
	const filtered = (0, import_react.useMemo)(() => {
		if (needle.length < 2) return pressMap;
		return pressMap.filter((item) => norm(`${item.title} ${item.city} ${item.institution} ${item.years} ${item.note}`).includes(needle));
	}, [needle]);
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
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
					className: "mt-4 text-xs tracking-widest text-stamp uppercase",
					children: "Siglos XIX y XX"
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h1", {
					className: "nameplate mt-2 text-4xl sm:text-6xl",
					children: "Mapa de la prensa argentina digitalizada"
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
					className: "mt-3 max-w-xl text-sm text-muted",
					children: [mapOnly.length, " publicaciones que no están en Archive.org ni en Ahira. El enlace abre la biblioteca que las digitalizó."]
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
					className: "mt-3 max-w-xl text-sm",
					children: [
						"También,",
						" ",
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Link, {
							to: "/iai",
							className: "underline",
							children: [iaiTitles.length, " revistas del Instituto Ibero-Americano de Berlín"]
						}),
						"."
					]
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
					className: "mt-3 max-w-xl text-sm",
					children: [
						"Sacado del trabajo de Juan Buonuome y Gabriela Barolo en el CONICET,",
						" ",
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)("a", {
							href: "https://ri.conicet.gov.ar/handle/11336/298512",
							target: "_blank",
							rel: "noreferrer",
							className: "underline",
							children: "Mapa de la prensa argentina digitalizada"
						}),
						"."
					]
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("label", {
					className: "mt-6 block max-w-xl",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
						className: "text-xs tracking-widest text-muted uppercase",
						children: "Publicación"
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
						value: q,
						onChange: (event) => setQ(event.target.value),
						className: "mt-1 h-12 w-full border border-ink bg-sheet px-3 text-base outline-none"
					})]
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
					className: "mt-4 text-sm text-muted",
					children: [
						filtered.length,
						" ",
						filtered.length === 1 ? "publicación" : "publicaciones"
					]
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)("ul", {
					className: "mt-3 divide-y divide-rule border-y border-rule",
					children: filtered.map((item) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)(PressRow, { item }, `${item.title}|${item.url}`))
				}),
				filtered.length === 0 ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
					className: "mt-6 text-sm text-muted",
					children: "Ninguna publicación coincide con esa búsqueda."
				}) : null,
				/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
					className: "mt-8 max-w-xl text-xs text-muted",
					children: [
						"Fuente: Juan Buonuome y Gabriela Barolo,",
						" ",
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)("a", {
							href: "https://ri.conicet.gov.ar/handle/11336/298512",
							target: "_blank",
							rel: "noreferrer",
							className: "underline",
							children: "Mapa de la prensa argentina digitalizada"
						}),
						", CONICET, actualización de agosto de 2026. Los archivos pueden cambiar el enlace o el acceso."
					]
				})
			]
		})]
	});
}
function PressRow({ item }) {
	const local = hereHref(item.here);
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("li", {
		className: "py-4",
		children: [
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1",
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h2", {
					className: "nameplate text-2xl leading-tight",
					children: item.title
				}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
					className: "text-sm text-muted",
					children: [item.city, item.years].filter(Boolean).join(" · ")
				})]
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
				className: "mt-1 text-sm text-muted",
				children: [
					item.institution,
					item.rhythm,
					item.digitized ? `Digitalizado: ${item.digitized}` : ""
				].filter(Boolean).join(" · ")
			}),
			item.note ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
				className: "mt-1 max-w-3xl text-sm text-muted",
				children: item.note
			}) : null,
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "mt-2 flex flex-wrap items-center gap-3 text-sm",
				children: [
					item.access ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
						className: "border border-rule px-2 py-1 text-muted",
						children: item.access
					}) : null,
					item.ocr === "Sí" ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
						className: "border border-rule px-2 py-1 text-muted",
						children: "Con OCR"
					}) : null,
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)("a", {
						href: item.url,
						target: "_blank",
						rel: "noreferrer",
						className: "inline-flex min-h-11 items-center underline",
						children: "Abrir el archivo"
					}),
					local?.to === "/p/$slug" ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Link, {
						to: "/p/$slug",
						params: { slug: local.slug },
						search: {
							q: "",
							nota: "",
							year: "",
							page: 1,
							sort: "",
							item: ""
						},
						className: "inline-flex min-h-11 items-center underline",
						children: "Buscar acá"
					}) : null,
					local?.to === "/ahira/$slug" ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Link, {
						to: "/ahira/$slug",
						params: { slug: local.slug },
						search: {
							q: "",
							year: "",
							page: 1,
							item: ""
						},
						className: "inline-flex min-h-11 items-center underline",
						children: "Buscar acá"
					}) : null
				]
			})
		]
	});
}
//#endregion
export { PressMap as component };
