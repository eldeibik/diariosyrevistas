import { i as __toESM } from "../_runtime.mjs";
import { C as require_jsx_runtime, b as Link, tt as require_react } from "../_libs/@tanstack/react-router+[...].mjs";
import { t as ahiraMags } from "./ahira-DaOZw7E_.mjs";
import { S as readYear, f as norm } from "./archive-CEP4cS8h.mjs";
import { a as Route$4, s as TopBar } from "./router-Dhf7hFSE.mjs";
import { t as AhiraCard } from "./ahira-card-ENCR4qYK.mjs";
//#region node_modules/.nitro/vite/services/ssr/assets/ahira.index-BJbYjjF4.js
var import_react = /* @__PURE__ */ __toESM(require_react());
var import_jsx_runtime = require_jsx_runtime();
function AhiraCatalog() {
	const search = Route$4.useSearch();
	const [q, setQ] = (0, import_react.useState)(search.q);
	const [year, setYear] = (0, import_react.useState)(search.year);
	const needle = norm(q.trim());
	const yearNum = /^(18|19|20)\d{2}$/.test(year) ? Number(year) : 0;
	const filtered = (0, import_react.useMemo)(() => {
		return ahiraMags.filter((mag) => {
			if (yearNum && (mag.to < yearNum || mag.from > yearNum)) return false;
			if (!needle) return true;
			return norm(`${mag.name} ${mag.years} ${mag.blurb}`).includes(needle);
		});
	}, [needle, yearNum]);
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
					children: "Archivo Histórico de Revistas Argentinas"
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h1", {
					className: "nameplate mt-2 text-5xl sm:text-7xl",
					children: "Ahira"
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
					className: "mt-3 max-w-xl text-sm text-muted",
					children: [ahiraMags.length, " revistas culturales, políticas y literarias. Cada ficha abre los ejemplares, el sumario y el PDF. El año deja las que se publicaban en esa fecha."]
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("form", {
					className: "mt-6 grid gap-3 sm:grid-cols-[1fr_8rem_auto]",
					onSubmit: (event) => event.preventDefault(),
					children: [
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("label", {
							className: "block",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
								className: "text-xs tracking-widest text-muted uppercase",
								children: "Revista"
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
								value: q,
								onChange: (event) => setQ(event.target.value),
								className: "mt-1 h-12 w-full border border-ink bg-sheet px-3 text-base outline-none"
							})]
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("label", {
							className: "block",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
								className: "text-xs tracking-widest text-muted uppercase",
								children: "Año"
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
								value: year,
								inputMode: "numeric",
								onChange: (event) => setYear(event.target.value.replace(/\D/g, "").slice(0, 4)),
								className: "mt-1 h-12 w-full border border-ink bg-sheet px-3 text-base outline-none"
							})]
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Link, {
							to: "/buscar",
							search: {
								q: q.trim(),
								year: readYear(year),
								until: "",
								page: 1,
								sort: "",
								pub: "ahira",
								item: ""
							},
							className: "inline-flex h-12 items-center justify-center self-end bg-ink px-4 text-sm text-paper",
							children: "Buscar"
						})
					]
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
					className: "mt-4 text-sm text-muted",
					children: [
						filtered.length,
						" ",
						filtered.length === 1 ? "revista" : "revistas",
						yearNum ? ` en ${yearNum}` : ""
					]
				}),
				filtered.length === 0 ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
					className: "mt-6 text-sm text-muted",
					children: "Ninguna revista de Ahira coincide."
				}) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
					className: "mt-4 grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4",
					children: filtered.map((mag) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)(AhiraCard, {
						mag,
						year: readYear(year)
					}, mag.slug))
				})
			]
		})]
	});
}
//#endregion
export { AhiraCatalog as component };
