import { C as require_jsx_runtime, b as Link } from "../_libs/@tanstack/react-router+[...].mjs";
import { s as TopBar } from "./router-Dhf7hFSE.mjs";
//#region node_modules/.nitro/vite/services/ssr/assets/ahira._slug-BLZy0YSd.js
var import_jsx_runtime = require_jsx_runtime();
function Missing() {
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
		className: "min-h-screen",
		children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(TopBar, {}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("main", {
			className: "mx-auto max-w-6xl px-4 py-16",
			children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h1", {
				className: "nameplate text-5xl",
				children: "No está en Ahira"
			}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Link, {
				to: "/ahira",
				search: {
					q: "",
					year: ""
				},
				className: "mt-4 inline-flex min-h-11 items-center text-stamp",
				children: "Volver al archivo"
			})]
		})]
	});
}
//#endregion
export { Missing as t };
