import { C as require_jsx_runtime, b as Link } from "../_libs/@tanstack/react-router+[...].mjs";
//#region node_modules/.nitro/vite/services/ssr/assets/buscar-ChGRYYYW.js
var import_jsx_runtime = require_jsx_runtime();
function SearchFailed({ reset }) {
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("main", {
		className: "mx-auto flex min-h-screen max-w-xl flex-col justify-center gap-4 px-6",
		children: [
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h1", {
				className: "nameplate text-4xl",
				children: "La búsqueda no llegó"
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
				className: "text-sm text-muted",
				children: "El archivo tardó demasiado y se cortó la conexión. No se rompió la página: probá de nuevo."
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "flex gap-4",
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
					type: "button",
					onClick: () => reset(),
					className: "min-h-11 bg-ink px-4 text-sm text-paper",
					children: "Probar de nuevo"
				}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Link, {
					to: "/",
					className: "inline-flex min-h-11 items-center text-sm text-muted",
					children: "Volver al mostrador"
				})]
			})
		]
	});
}
//#endregion
export { SearchFailed as errorComponent };
