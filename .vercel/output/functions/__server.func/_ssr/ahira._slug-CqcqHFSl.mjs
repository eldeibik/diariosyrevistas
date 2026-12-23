import { C as require_jsx_runtime, b as Link, x as useNavigate } from "../_libs/@tanstack/react-router+[...].mjs";
import { t as Missing } from "./ahira._slug-BLZy0YSd.mjs";
import { n as getAhiraMag } from "./ahira-DaOZw7E_.mjs";
import { i as Route$3, s as TopBar } from "./router-Dhf7hFSE.mjs";
import { t as IssueBrowser } from "./issue-browser-HctADAKB.mjs";
//#region node_modules/.nitro/vite/services/ssr/assets/ahira._slug-CqcqHFSl.js
var import_jsx_runtime = require_jsx_runtime();
function MagazinePage() {
	const mag = getAhiraMag(Route$3.useParams().slug);
	const search = Route$3.useSearch();
	const result = Route$3.useLoaderData();
	const navigate = useNavigate({ from: Route$3.fullPath });
	if (!mag) return /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Missing, {});
	const notes = search.q.trim().length >= 2;
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
		className: "min-h-screen",
		children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(TopBar, {}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("main", {
			className: "mx-auto max-w-6xl px-4 pb-16",
			children: [
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Link, {
					to: "/ahira",
					search: {
						q: "",
						year: ""
					},
					className: "mt-4 inline-flex min-h-11 items-center text-sm text-muted",
					children: "Ahira"
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
					className: "mt-2 text-xs tracking-widest text-stamp uppercase",
					children: mag.years
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h1", {
					className: "nameplate mt-2 text-5xl sm:text-7xl",
					children: mag.name
				}),
				mag.blurb ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
					className: "mt-3 max-w-xl text-muted",
					children: mag.blurb
				}) : null,
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
					className: "mt-3 max-w-xl text-sm text-muted",
					children: "La palabra busca en el texto de los PDF y en el sumario. El año deja solo los ejemplares de esa fecha."
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("form", {
					method: "get",
					className: "mt-6 grid gap-3 sm:grid-cols-[1fr_8rem]",
					children: [
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("label", {
							className: "block sm:col-span-2",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
								className: "text-xs tracking-widest text-muted uppercase",
								children: "Palabra"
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
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "flex items-end gap-3",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
								type: "submit",
								className: "min-h-11 bg-ink px-4 text-sm text-paper transition-transform duration-150 ease-out active:scale-[0.96]",
								children: "Buscar"
							}), search.q || search.year ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
								type: "button",
								className: "min-h-11 px-2 text-sm text-muted",
								onClick: () => void navigate({ search: {
									q: "",
									year: "",
									page: 1,
									item: ""
								} }),
								children: "Limpiar"
							}) : null]
						})
					]
				}, `${search.q}|${search.year}`),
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
					fallbackSlug: `ahira:${mag.slug}`,
					fallbackName: mag.name,
					kind: notes ? "notes" : "issues",
					term: notes ? search.q : "",
					emptyHint: notes ? "No está en los ejemplares leídos ni en el sumario de esta revista." : "No hay ejemplares de esta revista para ese filtro.",
					onlyListed: true
				})
			]
		})]
	});
}
//#endregion
export { MagazinePage as component };
