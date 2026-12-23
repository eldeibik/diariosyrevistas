import { i as __toESM } from "../_runtime.mjs";
import { C as require_jsx_runtime, b as Link, tt as require_react } from "../_libs/@tanstack/react-router+[...].mjs";
import { c as iaiTitles, i as iaiDecades, o as iaiKind, s as iaiSpan } from "./iai-DaEKaBU3.mjs";
import { s as TopBar } from "./router-Dhf7hFSE.mjs";
import { t as IaiCard } from "./iai-card-kiAwJ7ef.mjs";
//#region node_modules/.nitro/vite/services/ssr/assets/iai.index-D40EQIiy.js
var import_react = /* @__PURE__ */ __toESM(require_react());
var import_jsx_runtime = require_jsx_runtime();
var decades = iaiDecades();
function IaiCatalog() {
	const [kind, setKind] = (0, import_react.useState)("");
	const [decade, setDecade] = (0, import_react.useState)(0);
	const filtered = (0, import_react.useMemo)(() => {
		return iaiTitles.filter((title) => {
			if (kind && iaiKind(title.tipo) !== kind) return false;
			if (!decade) return true;
			const span = iaiSpan(title.anios);
			if (!span) return false;
			return span.from <= decade + 9 && span.to >= decade;
		});
	}, [kind, decade]);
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
					children: "Ibero-Amerikanisches Institut"
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h1", {
					className: "nameplate mt-2 text-5xl sm:text-7xl",
					children: "IAI"
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
					className: "mt-3 max-w-xl text-sm text-muted",
					children: [iaiTitles.length, " revistas argentinas digitalizadas en Berlín. Si el título ya está en el sitio, la ficha abre esa página."]
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "mt-6 flex flex-wrap gap-2",
					children: [
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)(FilterChip, {
							active: kind === "",
							label: "Todos los tipos",
							onClick: () => setKind("")
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)(FilterChip, {
							active: kind === "teatro",
							label: "Teatro y novela semanal",
							onClick: () => setKind("teatro")
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)(FilterChip, {
							active: kind === "revista",
							label: "Revista",
							onClick: () => setKind("revista")
						})
					]
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "mt-3 flex flex-wrap gap-2",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(FilterChip, {
						active: decade === 0,
						label: "Todas las décadas",
						onClick: () => setDecade(0)
					}), decades.map((item) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)(FilterChip, {
						active: decade === item,
						label: String(item),
						onClick: () => setDecade(item)
					}, item))]
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
					className: "mt-4 text-sm text-muted",
					children: [
						filtered.length,
						" ",
						filtered.length === 1 ? "revista" : "revistas"
					]
				}),
				filtered.length === 0 ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
					className: "mt-6 text-sm text-muted",
					children: "Ninguna revista del IAI coincide."
				}) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
					className: "mt-4 grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4",
					children: filtered.map((title) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)(IaiCard, { title }, title.slug))
				})
			]
		})]
	});
}
function FilterChip({ active, label, onClick }) {
	return /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
		type: "button",
		onClick,
		className: `min-h-11 border px-2 text-sm transition-transform duration-150 ease-out active:scale-[0.96] ${active ? "border-stamp bg-stamp/10 text-ink" : "border-rule text-muted"}`,
		children: label
	});
}
//#endregion
export { IaiCatalog as component };
