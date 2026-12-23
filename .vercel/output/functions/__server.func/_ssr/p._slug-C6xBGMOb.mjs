import { C as require_jsx_runtime, b as Link, x as useNavigate } from "../_libs/@tanstack/react-router+[...].mjs";
import { D as sharesNoteIndex, d as getPublication, m as opensFromTheStart } from "./archive-CEP4cS8h.mjs";
import { n as Route, s as TopBar } from "./router-Dhf7hFSE.mjs";
import { t as IssueBrowser } from "./issue-browser-HctADAKB.mjs";
import { t as Missing } from "./p._slug-B7z5BIWD.mjs";
//#region node_modules/.nitro/vite/services/ssr/assets/p._slug-C6xBGMOb.js
var import_jsx_runtime = require_jsx_runtime();
function PublicationPage() {
	const pub = getPublication(Route.useParams().slug);
	const search = Route.useSearch();
	const result = Route.useLoaderData();
	const navigate = useNavigate({ from: Route.fullPath });
	if (!pub) return /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Missing, {});
	const sort = search.sort || (!pub.dated ? "popular" : opensFromTheStart(pub) ? "oldest" : "newest");
	const notes = search.nota.trim().length >= 2;
	const ownText = !sharesNoteIndex(pub.query);
	const go = (patch) => {
		navigate({ search: (prev) => ({
			...prev,
			page: 1,
			item: "",
			...patch
		}) });
	};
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
				/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
					className: "mt-2 text-xs tracking-widest text-stamp uppercase",
					children: [
						pub.city,
						" · ",
						pub.rhythm
					]
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h1", {
					className: "nameplate mt-2 text-5xl sm:text-7xl",
					children: pub.masthead
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
					className: "mt-3 max-w-xl text-muted",
					children: pub.blurb
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
					className: "mt-1 text-sm",
					children: [pub.years, pub.badge ? ` · ${pub.badge}` : ""]
				}),
				pub.note ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
					className: "mt-2 max-w-xl text-sm text-muted",
					children: pub.note
				}) : null,
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
					className: "mt-3 max-w-xl text-sm text-muted",
					children: "La palabra busca dentro de las notas, en el texto que Archive.org leyó. Si además ponés un año, se recorta entre las primeras coincidencias: el índice no parte el archivo por fecha. Sin palabra, el año sí lista solo las tapas de ese año."
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("form", {
					className: "mt-6 grid gap-3 sm:grid-cols-[1fr_8rem_11rem]",
					onSubmit: (event) => {
						event.preventDefault();
						const data = new FormData(event.currentTarget);
						go({
							q: String(data.get("q") || ""),
							nota: String(data.get("nota") || ""),
							year: String(data.get("year") || ""),
							sort: String(data.get("sort") || "")
						});
					},
					children: [
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("label", {
							className: "block sm:col-span-3",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
								className: "text-xs tracking-widest text-muted uppercase",
								children: "Palabra en la nota"
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
								name: "nota",
								defaultValue: search.nota,
								className: "mt-1 h-12 w-full border border-ink bg-sheet px-3 text-base outline-none"
							})]
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("label", {
							className: "block",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
								className: "text-xs tracking-widest text-muted uppercase",
								children: "Fecha o número"
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
								name: "q",
								defaultValue: search.q,
								className: "mt-1 h-12 w-full border border-ink bg-sheet px-3 text-base outline-none"
							})]
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("label", {
							className: "block",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
								className: "text-xs tracking-widest text-muted uppercase",
								children: "Año"
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
								name: "year",
								inputMode: "numeric",
								defaultValue: search.year,
								className: "mt-1 h-12 w-full border border-ink bg-sheet px-3 text-base outline-none"
							})]
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("label", {
							className: "block",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
								className: "text-xs tracking-widest text-muted uppercase",
								children: "Orden"
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("select", {
								name: "sort",
								defaultValue: sort,
								className: "mt-1 h-12 w-full border border-ink bg-sheet px-3 text-base outline-none",
								children: [
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
										value: "newest",
										children: "Más nuevos"
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
										value: "oldest",
										children: "Más viejos"
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
										value: "popular",
										children: "Más vistos"
									})
								]
							})]
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "flex gap-3 sm:col-span-3",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
								type: "submit",
								className: "min-h-11 bg-ink px-4 text-sm text-paper transition-transform duration-150 ease-out active:scale-[0.96]",
								children: "Buscar"
							}), search.q || search.nota || search.year ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
								type: "button",
								className: "min-h-11 px-2 text-sm text-muted",
								onClick: () => go({
									q: "",
									nota: "",
									year: ""
								}),
								children: "Limpiar"
							}) : null]
						})
					]
				}, `${search.q}|${search.nota}|${search.year}|${sort}`),
				notes && ownText ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
					className: "mt-4 max-w-xl text-sm text-muted",
					children: "Esta ficha no está en la búsqueda general. Acá sí se revisa su texto."
				}) : null,
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)(IssueBrowser, {
					result,
					page: search.page,
					onPage: (page) => void navigate({ search: (prev) => ({
						...prev,
						page
					}) }),
					activeId: search.item,
					onOpen: (item) => void navigate({ search: (prev) => ({
						...prev,
						item
					}) }),
					onClose: () => void navigate({ search: (prev) => ({
						...prev,
						item: ""
					}) }),
					fallbackSlug: pub.slug,
					fallbackName: pub.name,
					kind: notes ? "notes" : "issues",
					term: notes ? search.nota : ""
				})
			]
		})]
	});
}
//#endregion
export { PublicationPage as component };
