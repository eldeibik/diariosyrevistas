import { C as require_jsx_runtime, b as Link } from "../_libs/@tanstack/react-router+[...].mjs";
import { r as iaiCountLabel, t as getIai } from "./iai-DaEKaBU3.mjs";
import { r as Route$1, s as TopBar } from "./router-Dhf7hFSE.mjs";
import { t as Cover } from "./cover-DG8weNK8.mjs";
import { t as IaiHits } from "./iai-hits-ZxGe2brI.mjs";
import { t as Missing } from "./iai._slug-ikf0fr8T.mjs";
//#region node_modules/.nitro/vite/services/ssr/assets/iai._slug-Cn-t5HOL.js
var import_jsx_runtime = require_jsx_runtime();
function IaiPage() {
	const title = getIai(Route$1.useParams().slug);
	const search = Route$1.useSearch();
	if (!title) return /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Missing, {});
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
		className: "min-h-screen",
		children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(TopBar, {}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("main", {
			className: "mx-auto max-w-6xl px-4 pb-16",
			children: [
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Link, {
					to: "/iai",
					className: "mt-4 inline-flex min-h-11 items-center text-sm text-muted",
					children: "IAI"
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
					className: "mt-4 text-xs tracking-widest text-stamp uppercase",
					children: title.lugar || "Berlín"
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h1", {
					className: "nameplate mt-2 text-5xl text-balance sm:text-7xl",
					children: title.titulo
				}),
				title.subtitulo ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
					className: "mt-3 max-w-xl text-muted",
					children: title.subtitulo
				}) : null,
				/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
					className: "mt-3 text-sm text-muted",
					children: [
						title.anios || "Sin fecha",
						" · ",
						iaiCountLabel(title.numeros)
					]
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "mt-6 flex flex-col gap-6 sm:flex-row sm:items-start",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
						className: "aspect-3/4 w-40 shrink-0 overflow-hidden border border-rule bg-paper sm:w-52",
						children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Cover, {
							id: "",
							src: title.portada,
							alt: `Tapa de ${title.titulo}`,
							initial: title.titulo,
							className: "h-full w-full object-cover object-top"
						})
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "min-w-0 flex-1",
						children: [
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("a", {
								href: title.url,
								target: "_blank",
								rel: "noreferrer",
								className: "inline-flex min-h-11 items-center bg-ink px-4 text-sm text-paper",
								children: "Ver en el IAI"
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
								className: "mt-4 max-w-xl text-sm text-muted",
								children: "La palabra busca dentro de esta revista, en el texto digitalizado en Berlín."
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("form", {
								method: "get",
								className: "mt-4 flex flex-col gap-3 sm:flex-row sm:items-end",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("label", {
									className: "block min-w-0 flex-1",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
										className: "text-xs tracking-widest text-muted uppercase",
										children: "Palabra"
									}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
										name: "q",
										defaultValue: search.q,
										className: "mt-1 h-12 w-full border border-ink bg-sheet px-3 text-base outline-none"
									})]
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
									type: "submit",
									className: "min-h-11 bg-ink px-4 text-sm text-paper transition-transform duration-150 ease-out active:scale-[0.96]",
									children: "Buscar"
								})]
							})
						]
					})]
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)(IaiHits, {
					q: search.q,
					pi: title.pi,
					heading: "En esta revista"
				})
			]
		})]
	});
}
//#endregion
export { IaiPage as component };
