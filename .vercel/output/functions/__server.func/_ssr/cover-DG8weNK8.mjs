import { i as __toESM } from "../_runtime.mjs";
import { C as require_jsx_runtime, tt as require_react } from "../_libs/@tanstack/react-router+[...].mjs";
import { i as coverUrl } from "./archive-CEP4cS8h.mjs";
//#region node_modules/.nitro/vite/services/ssr/assets/cover-DG8weNK8.js
var import_react = /* @__PURE__ */ __toESM(require_react());
var import_jsx_runtime = require_jsx_runtime();
var waiting = /* @__PURE__ */ new Map();
var watcher = null;
function watch(element, onNear) {
	if (typeof IntersectionObserver === "undefined") {
		onNear();
		return () => {};
	}
	watcher ??= new IntersectionObserver((entries) => {
		for (const entry of entries) {
			if (!entry.isIntersecting) continue;
			waiting.get(entry.target)?.();
			waiting.delete(entry.target);
			watcher?.unobserve(entry.target);
		}
	}, { rootMargin: "280px 0px" });
	waiting.set(element, onNear);
	watcher.observe(element);
	return () => {
		waiting.delete(element);
		watcher?.unobserve(element);
	};
}
function Cover({ id, src, alt, className, initial, whenVisible = false }) {
	const full = src || (id ? coverUrl(id) : "");
	const [current, setCurrent] = (0, import_react.useState)(whenVisible ? "" : full);
	const [failed, setFailed] = (0, import_react.useState)(!full);
	const [box, setBox] = (0, import_react.useState)(null);
	(0, import_react.useEffect)(() => {
		if (!whenVisible || !full || current) return;
		if (!box) return;
		return watch(box, () => setCurrent(full));
	}, [
		whenVisible,
		full,
		current,
		box
	]);
	return /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
		ref: setBox,
		className: "h-full w-full",
		children: current ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("img", {
			src: current,
			alt,
			loading: "lazy",
			decoding: "async",
			referrerPolicy: "no-referrer",
			onError: () => {
				setFailed(true);
				setCurrent("");
			},
			className
		}) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
			className: `flex h-full w-full items-center justify-center bg-paper text-ink ${className ?? ""}`,
			children: failed ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
				className: "nameplate text-3xl italic text-ink/30",
				children: initial.slice(0, 1)
			}) : null
		})
	});
}
//#endregion
export { Cover as t };
