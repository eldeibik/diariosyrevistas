import { i as __toESM } from "../_runtime.mjs";
import { B as parseSearchWith, C as require_jsx_runtime, S as useRouter, V as stringifySearchWith, Z as redirect, _ as lazyRouteComponent, b as Link, d as Scripts, et as notFound, f as HeadContent, g as Outlet, h as createRouter, tt as require_react, v as createFileRoute, y as createRootRoute } from "../_libs/@tanstack/react-router+[...].mjs";
import { c as stripSearchParams } from "../_libs/@tanstack/router-core+[...].mjs";
import { n as getAhiraMag } from "./ahira-DaOZw7E_.mjs";
import { t as createServerFn } from "./ssr.mjs";
import { S as readYear, b as readOrder, d as getPublication, i as coverUrl, x as readPage } from "./archive-CEP4cS8h.mjs";
import { a as iaiDest, r as iaiCountLabel, t as getIai } from "./iai-DaEKaBU3.mjs";
import { a as searchIssues, i as searchAhira, o as searchNotes, t as createSsrRpc } from "./archive.functions-w6PPvop7.mjs";
import { n as TriangleAlert } from "../_libs/lucide-react.mjs";
import { a as union, i as string, n as number, r as object, t as literal } from "../_libs/zod.mjs";
//#region node_modules/.nitro/vite/services/ssr/assets/top-bar-ChDSMzV0.js
var import_react = /* @__PURE__ */ __toESM(require_react());
var import_jsx_runtime = require_jsx_runtime();
var KEY = "kiosco-guardados";
var SAVED_EVENT = "kiosco-saved";
function readSaved() {
	if (typeof window === "undefined") return [];
	try {
		const raw = localStorage.getItem(KEY);
		if (!raw) return [];
		const parsed = JSON.parse(raw);
		if (!Array.isArray(parsed)) return [];
		return parsed.filter((item) => item && typeof item.id === "string").slice(0, 200);
	} catch {
		return [];
	}
}
function isSaved(id) {
	return readSaved().some((item) => item.id === id);
}
function toggleSaved(item) {
	const current = readSaved();
	const next = current.some((entry) => entry.id === item.id) ? current.filter((entry) => entry.id !== item.id) : [item, ...current].slice(0, 200);
	localStorage.setItem(KEY, JSON.stringify(next));
	window.dispatchEvent(new Event(SAVED_EVENT));
	return next;
}
function TopBar() {
	const [saved, setSaved] = (0, import_react.useState)(null);
	(0, import_react.useEffect)(() => {
		const sync = () => setSaved(readSaved().length);
		sync();
		window.addEventListener(SAVED_EVENT, sync);
		window.addEventListener("storage", sync);
		return () => {
			window.removeEventListener(SAVED_EVENT, sync);
			window.removeEventListener("storage", sync);
		};
	}, []);
	return /* @__PURE__ */ (0, import_jsx_runtime.jsx)("header", {
		className: "border-b border-ink bg-ink text-paper",
		children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
			className: "mx-auto flex max-w-6xl items-center justify-between gap-4 px-4 py-3",
			children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Link, {
				to: "/",
				className: "flex min-w-0 items-center gap-2",
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
					className: "size-2 shrink-0 bg-stamp",
					"aria-hidden": "true"
				}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
					className: "nameplate text-lg italic leading-none sm:text-2xl lg:text-3xl",
					children: "Diarios y revistas"
				})]
			}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("nav", {
				className: "flex items-center gap-3 text-sm sm:gap-4",
				children: [
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Link, {
						to: "/ahira",
						search: {
							q: "",
							year: ""
						},
						className: "inline-flex min-h-11 items-center",
						children: "Ahira"
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Link, {
						to: "/iai",
						className: "inline-flex min-h-11 items-center",
						children: "IAI"
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Link, {
						to: "/mapa",
						className: "inline-flex min-h-11 items-center",
						children: "Mapa"
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Link, {
						to: "/guardados",
						className: "inline-flex min-h-11 items-center",
						children: ["Guardados", saved ? ` ${saved}` : ""]
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)("a", {
						href: "https://archive.org",
						target: "_blank",
						rel: "noreferrer",
						className: "hidden min-h-11 items-center text-paper/80 sm:inline-flex",
						children: "Archive.org"
					})
				]
			})]
		})
	});
}
//#endregion
//#region node_modules/.nitro/vite/services/ssr/assets/seo-C3PZe0y9.js
var SITE_ORIGIN = "https://diariosyrevistas.grok.me";
var FALLBACK_IMAGE = `${SITE_ORIGIN}/og.png`;
function clip(text, max = 170) {
	const clean = text.replace(/\s+/g, " ").trim();
	if (clean.length <= max) return clean;
	const cut = clean.slice(0, max - 1);
	const space = cut.lastIndexOf(" ");
	return `${(space > 80 ? cut.slice(0, space) : cut).trimEnd()}…`;
}
function pageMeta(opts) {
	const url = new URL(opts.path, SITE_ORIGIN).href;
	const image = opts.image || FALLBACK_IMAGE;
	return {
		meta: [
			{ title: opts.title },
			{
				name: "description",
				content: opts.description
			},
			{
				property: "og:title",
				content: opts.title
			},
			{
				property: "og:description",
				content: opts.description
			},
			{
				property: "og:url",
				content: url
			},
			{
				property: "og:image",
				content: image
			}
		],
		links: [{
			rel: "canonical",
			href: url
		}]
	};
}
function publicationMeta(pub) {
	return pageMeta({
		title: `${pub.name} · Diarios y revistas`,
		description: clip(`${pub.name}, ${pub.city}, ${pub.years}. ${pub.blurb}`),
		path: `/p/${pub.slug}`,
		image: pub.cover ? coverUrl(pub.cover) : void 0
	});
}
function ahiraMeta(mag) {
	return pageMeta({
		title: `${mag.name} · Ahira`,
		description: clip(`${mag.name}, ${mag.years}. ${mag.blurb}`),
		path: `/ahira/${mag.slug}`,
		image: mag.cover || void 0
	});
}
//#endregion
//#region node_modules/.nitro/vite/services/ssr/assets/router-Dhf7hFSE.js
var __defProp = Object.defineProperty;
var __exportAll = (all, no_symbols) => {
	let target = {};
	for (var name in all) __defProp(target, name, {
		get: all[name],
		enumerable: true
	});
	if (!no_symbols) __defProp(target, Symbol.toStringTag, { value: "Module" });
	return target;
};
var FALLBACK_MESSAGE = "Ocurrió un error inesperado. Recargá la página.";
function errorMessage(error) {
	if (error instanceof Error && error.message) return error.message;
	if (typeof error === "string" && error) return error;
	return FALLBACK_MESSAGE;
}
function AppErrorComponent({ error }) {
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("main", {
		className: "flex min-h-screen flex-col items-center justify-center gap-3 bg-paper px-6 text-center text-ink",
		children: [
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
				className: "text-stamp",
				"aria-hidden": "true",
				children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(TriangleAlert, {
					className: "size-10",
					strokeWidth: 2
				})
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h1", {
				className: "nameplate text-3xl",
				children: "Algo se rompió"
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
				className: "max-w-md text-sm break-words text-muted",
				children: errorMessage(error)
			})
		]
	});
}
/**
* Path-based preview hosts serve the dev server under `/{port_id}/` and strip
* that prefix before forwarding, so SSR sees `/` while the browser URL keeps the
* prefix. TanStack Start resets `basepath` on hydration, so a `rewrite` keeps
* client routing and generated links aligned with the public URL.
*/
var PATH_BASED_PREVIEW_HOSTS = /* @__PURE__ */ new Set([
	"preview.grok.genai.mil",
	"preview.grok.mil",
	"preview.grokgsac.com"
]);
var PORT_ID_PREFIX = /^\/hds-[a-z0-9]+-\d+-[a-z0-9]+(?=\/|$)/i;
function previewPathPrefix(hostname, pathname) {
	if (!PATH_BASED_PREVIEW_HOSTS.has(hostname.toLowerCase())) return void 0;
	return PORT_ID_PREFIX.exec(pathname)?.[0];
}
function prefixRewrite(prefix) {
	return {
		input: ({ url }) => {
			if (url.pathname === prefix) url.pathname = "/";
			else if (url.pathname.startsWith(`${prefix}/`)) url.pathname = url.pathname.slice(prefix.length);
			return url;
		},
		output: ({ url }) => {
			url.pathname = `${prefix}${url.pathname}`;
			return url;
		}
	};
}
function previewPathRewrite() {
	if (typeof window === "undefined") return void 0;
	const prefix = previewPathPrefix(window.location.hostname, window.location.pathname);
	return prefix ? prefixRewrite(prefix) : void 0;
}
/**
* App-wide client provider mounted once near the root (in `src/routes/__root.tsx`):
*
*   <AuthProvider><Outlet /></AuthProvider>
*
* Better Auth's React client (`@/lib/auth/client`) needs NO context provider —
* its `useSession()` works standalone — so this is a passthrough today. It's
* kept as the single, stable mount point for any future client-side providers
* (e.g. a toast or theme provider) without churning the root shell.
*/
function AuthProvider({ children }) {
	return /* @__PURE__ */ (0, import_jsx_runtime.jsx)(import_jsx_runtime.Fragment, { children });
}
var CONNECTOR_TOKEN_READY_EVENT = "grok:connector-token-ready";
function isGrokEmbedderOrigin(origin) {
	try {
		const url = new URL(origin);
		if (url.protocol !== "https:" && url.protocol !== "http:") return false;
		const host = url.hostname.toLowerCase();
		if (host === "grok.com" || host.endsWith(".grok.com")) return true;
		if (host === "localhost" || host === "127.0.0.1" || host === "[::1]") return true;
		return false;
	} catch {
		return false;
	}
}
function isSandboxPreviewGuestHost(hostname) {
	const host = hostname.toLowerCase();
	return host === "grok-sandbox.com" || host.endsWith(".grok-sandbox.com");
}
function isRemintPreviewPair(guestHost, parentHost) {
	const guest = guestHost.toLowerCase();
	const parent = parentHost.toLowerCase();
	const i = guest.indexOf(".preview.");
	if (i <= 0) return false;
	const label = guest.slice(0, i);
	const rest = guest.slice(i + 9);
	if (label.includes(".") || !rest.includes(".")) return false;
	return parent === rest || parent === `grok.${rest}`;
}
function resolveParentEmbedderOrigin(parentIsSelf, referrer, ancestorOrigin, guestHostname = "") {
	if (parentIsSelf) return null;
	for (const candidate of [referrer, ancestorOrigin ?? ""].filter(Boolean)) try {
		const url = new URL(candidate.includes("://") ? candidate : `https://${candidate}`);
		if (url.protocol !== "https:" && url.protocol !== "http:") continue;
		if (isGrokEmbedderOrigin(url.origin)) return url.origin;
		if (isSandboxPreviewGuestHost(guestHostname) || isRemintPreviewPair(guestHostname, url.hostname)) return url.origin;
	} catch {}
	return null;
}
/**
* Guest side of the grok-web ↔ sandbox preview postMessage bridge.
*
* Activates only when this page is framed by an allowlisted Grok embedder.
* Top-level runs (download/export, local `npm run dev`, deployed sites) noop.
*/
var PREVIEW_BRIDGE_CHANNEL = "grok-preview-bridge";
var EnvelopeSchema = object({
	channel: literal(PREVIEW_BRIDGE_CHANNEL),
	version: number().int().positive(),
	type: string().min(1)
});
var HelloSchema = EnvelopeSchema.extend({ type: literal("hello") });
var NavigateSchema = EnvelopeSchema.extend({
	type: literal("navigate"),
	path: string().min(1)
});
var HistorySchema = EnvelopeSchema.extend({
	type: literal("history"),
	delta: union([literal(-1), literal(1)])
});
var ConnectorTokenReadySchema = EnvelopeSchema.extend({ type: literal("connector-token-ready") });
function isSafeBridgePath(path) {
	if (!path.startsWith("/") || path.startsWith("//") || path.includes("\\")) return false;
	try {
		return new URL(path, "https://preview.invalid").origin === "https://preview.invalid";
	} catch {
		return false;
	}
}
/**
* Origin of the Grok embedder framing this page, or null when the page runs
* top-level (download/export, local `npm run dev`, deployed sites) or under a
* non-Grok parent. Client-only; null during SSR.
*/
function resolveCurrentEmbedderOrigin() {
	if (typeof window === "undefined") return null;
	const ancestorOrigin = typeof location.ancestorOrigins !== "undefined" && location.ancestorOrigins.length > 0 ? location.ancestorOrigins[0] : null;
	return resolveParentEmbedderOrigin(window.parent === window, document.referrer, ancestorOrigin, window.location.hostname);
}
/**
* Install host↔guest messaging. Returns a dispose function.
* Noops (returns a no-op dispose) when not embedded under a Grok parent.
*/
function installPreviewHostBridge(options = {}) {
	const parentOrigin = resolveCurrentEmbedderOrigin();
	if (parentOrigin === null) return () => {};
	const ROOT_STATE_KEY = "__grokPreviewBridgeRoot";
	const originalPushState = window.history.pushState.bind(window.history);
	const originalReplaceState = window.history.replaceState.bind(window.history);
	const isAtHistoryRoot = () => {
		const state = window.history.state;
		return Boolean(state && typeof state === "object" && state[ROOT_STATE_KEY] === true);
	};
	try {
		const current = window.history.state;
		if (!(current !== null && typeof current === "object" && Object.prototype.hasOwnProperty.call(current, ROOT_STATE_KEY))) {
			const isRoot = window.history.length <= 1;
			originalReplaceState(current && typeof current === "object" ? {
				...current,
				[ROOT_STATE_KEY]: isRoot
			} : { [ROOT_STATE_KEY]: isRoot }, "", window.location.href);
		}
	} catch {}
	const post = (message) => {
		window.parent.postMessage(message, parentOrigin);
	};
	const reportLocation = () => {
		post({
			channel: PREVIEW_BRIDGE_CHANNEL,
			version: 1,
			type: "location",
			path: window.location.pathname || "/",
			search: window.location.search,
			hash: window.location.hash
		});
	};
	const reportRoutes = () => {
		const paths = options.getRoutePaths?.() ?? [];
		post({
			channel: PREVIEW_BRIDGE_CHANNEL,
			version: 1,
			type: "routes",
			paths
		});
	};
	const defaultNavigate = (path) => {
		if (!isSafeBridgePath(path)) return;
		try {
			const url = new URL(path, window.location.origin);
			if (url.origin !== window.location.origin) return;
			const next = `${url.pathname}${url.search}${url.hash}`;
			window.history.pushState(window.history.state, "", next);
			window.dispatchEvent(new PopStateEvent("popstate", { state: window.history.state }));
		} catch {}
	};
	const navigate = (path) => {
		if (!isSafeBridgePath(path)) return;
		if (options.navigate) {
			options.navigate(path);
			return;
		}
		defaultNavigate(path);
	};
	const announce = () => {
		reportLocation();
		reportRoutes();
		post({
			channel: PREVIEW_BRIDGE_CHANNEL,
			version: 1,
			type: "ready"
		});
	};
	const onHello = (data) => {
		if (!HelloSchema.safeParse(data).success) return;
		announce();
	};
	const onNavigate = (data) => {
		const parsed = NavigateSchema.safeParse(data);
		if (!parsed.success) return;
		navigate(parsed.data.path);
		queueMicrotask(reportLocation);
	};
	const onHistory = (data) => {
		const parsed = HistorySchema.safeParse(data);
		if (!parsed.success) return;
		if (parsed.data.delta === -1 && isAtHistoryRoot()) return;
		window.history.go(parsed.data.delta);
	};
	const onConnectorTokenReady = (data) => {
		if (!ConnectorTokenReadySchema.safeParse(data).success) return;
		window.dispatchEvent(new Event(CONNECTOR_TOKEN_READY_EVENT));
	};
	const hostMessageHandlers = /* @__PURE__ */ new Map([
		["hello", onHello],
		["navigate", onNavigate],
		["history", onHistory],
		["connector-token-ready", onConnectorTokenReady]
	]);
	const onMessage = (event) => {
		if (event.source !== window.parent) return;
		if (event.origin !== parentOrigin) return;
		const envelope = EnvelopeSchema.safeParse(event.data);
		if (!envelope.success || envelope.data.version !== 1) return;
		hostMessageHandlers.get(envelope.data.type)?.(event.data);
	};
	const onPopState = () => {
		reportLocation();
	};
	const onHashChange = () => {
		reportLocation();
	};
	window.history.pushState = (data, unused, url) => {
		const next = data && typeof data === "object" ? {
			...data,
			[ROOT_STATE_KEY]: false
		} : data;
		originalPushState(next, unused, url);
		reportLocation();
	};
	window.history.replaceState = (data, unused, url) => {
		const next = isAtHistoryRoot() ? {
			...data && typeof data === "object" ? data : {},
			[ROOT_STATE_KEY]: true
		} : data;
		originalReplaceState(next, unused, url);
		reportLocation();
	};
	window.addEventListener("message", onMessage);
	window.addEventListener("popstate", onPopState);
	window.addEventListener("hashchange", onHashChange);
	announce();
	return () => {
		window.removeEventListener("message", onMessage);
		window.removeEventListener("popstate", onPopState);
		window.removeEventListener("hashchange", onHashChange);
		window.history.pushState = originalPushState;
		window.history.replaceState = originalReplaceState;
	};
}
/** Collect static path patterns from a TanStack route tree (best-effort). */
function collectRoutePathsFromTree(routeTree) {
	const paths = /* @__PURE__ */ new Set();
	const walk = (node) => {
		if (!node || typeof node !== "object") return;
		const record = node;
		const full = typeof record.fullPath === "string" ? record.fullPath : typeof record.path === "string" ? record.path : null;
		if (full !== null && full !== "") paths.add(full.startsWith("/") ? full : `/${full}`);
		else if (full === "") paths.add("/");
		const children = record.children;
		if (Array.isArray(children)) for (const child of children) walk(child);
		else if (children && typeof children === "object") for (const child of Object.values(children)) walk(child);
	};
	walk(routeTree);
	return [...paths];
}
/**
* Mount once in `__root.tsx` so the Grok preview chrome can drive navigation
* (and later receive registered routes). Noops when the app is not embedded.
*/
function PreviewHostBridge() {
	const router = useRouter();
	(0, import_react.useEffect)(() => {
		return installPreviewHostBridge({
			navigate: (path) => {
				router.history.push(path);
			},
			getRoutePaths: () => collectRoutePathsFromTree(router.routeTree)
		});
	}, [router]);
	return null;
}
var styles_default = "/assets/styles-DXeJJye-.css";
var APP_NAME = "Diarios y revistas";
var Route$9 = createRootRoute({
	head: () => ({
		meta: [
			{ charSet: "utf-8" },
			{
				name: "viewport",
				content: "width=device-width, initial-scale=1"
			},
			{ title: APP_NAME },
			{
				name: "description",
				content: "Hemeroteca argentina: diarios y revistas de Internet Archive, para buscar una tapa o una palabra sin perderse en el catálogo."
			},
			{
				name: "apple-mobile-web-app-title",
				content: APP_NAME
			},
			{
				name: "theme-color",
				content: "#1c1612"
			}
		],
		links: [
			{
				rel: "icon",
				href: "/favicon.ico",
				sizes: "48x48"
			},
			{
				rel: "icon",
				type: "image/svg+xml",
				href: "/favicon.svg"
			},
			{
				rel: "stylesheet",
				href: styles_default
			},
			{
				rel: "icon",
				type: "image/png",
				sizes: "192x192",
				href: "/icon-192.png"
			},
			{
				rel: "apple-touch-icon",
				href: "/icon-180.png"
			},
			{
				rel: "manifest",
				href: "/manifest.webmanifest"
			},
			{
				rel: "preconnect",
				href: "https://fonts.googleapis.com"
			},
			{
				rel: "preconnect",
				href: "https://fonts.gstatic.com",
				crossOrigin: "anonymous"
			},
			{
				rel: "preconnect",
				href: "https://archive.org"
			},
			{
				rel: "preconnect",
				href: "https://ahira.com.ar"
			},
			{
				rel: "stylesheet",
				href: "https://fonts.googleapis.com/css2?family=Fraunces:ital,opsz,wght@0,9..144,560;0,9..144,700;1,9..144,560;1,9..144,680&family=Outfit:wght@400;500;600&display=swap"
			}
		]
	}),
	component: () => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("html", {
		lang: "es",
		suppressHydrationWarning: true,
		children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("head", { children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(HeadContent, {}) }), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("body", { children: [
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)(PreviewHostBridge, {}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)(AuthProvider, { children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Outlet, {}) }),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Scripts, {})
		] })]
	})
});
var $$splitComponentImporter$8 = () => import("./routes-aft3Tyix.mjs");
var Route$8 = createFileRoute("/")({
	beforeLoad: ({ search }) => {
		const raw = search.q;
		const q = typeof raw === "string" ? raw.replace(/\s+/g, " ").trim().slice(0, 80) : "";
		if (!q) return;
		throw redirect({
			to: "/buscar",
			search: {
				q,
				year: "",
				until: "",
				page: 1,
				sort: "",
				pub: "",
				item: ""
			}
		});
	},
	head: () => pageMeta({
		title: "Diarios y revistas",
		description: "Hemeroteca argentina: diarios y revistas de Internet Archive, Ahira y el IAI, para buscar una tapa o una palabra.",
		path: "/"
	}),
	component: lazyRouteComponent($$splitComponentImporter$8, "component")
});
var searchKiosk = createServerFn({ method: "GET" }).validator((input) => input).handler(createSsrRpc("15bc69768b46c9b0f312e7a2e013f4b6864058843a236cc76d5123d076aeb9d7"));
createServerFn({ method: "GET" }).validator((input) => input).handler(createSsrRpc("88818cb165aa5c317ba266bc4ff1fbff4e45a9cb8d47b4ba12e8386662c5321a"));
var $$splitComponentImporter$7 = () => import("./buscar-C8jGy3-I.mjs");
var $$splitErrorComponentImporter = () => import("./buscar-ChGRYYYW.mjs");
function readPub(value) {
	if (typeof value !== "string") return "";
	const raw = value.trim().slice(0, 160);
	if (raw === "archivo" || raw === "ahira") return "";
	if (raw.startsWith("ahira:")) {
		const slug = raw.slice(6);
		return getAhiraMag(slug) ? `ahira:${slug}` : "";
	}
	return getPublication(raw) ? raw : "";
}
var Route$7 = createFileRoute("/buscar")({
	validateSearch: (search) => ({
		q: typeof search.q === "string" ? search.q.slice(0, 80) : "",
		year: readYear(search.year),
		until: readYear(search.until),
		page: readPage(search.page),
		sort: readOrder(search.sort),
		pub: readPub(search.pub),
		item: typeof search.item === "string" ? search.item.slice(0, 240) : ""
	}),
	search: { middlewares: [stripSearchParams({
		q: "",
		year: "",
		until: "",
		page: 1,
		sort: "",
		pub: "",
		item: ""
	})] },
	loaderDeps: ({ search }) => ({
		q: search.q,
		year: search.year,
		until: search.until,
		page: search.page,
		sort: search.sort,
		pub: search.pub
	}),
	loader: ({ deps }) => searchKiosk({ data: {
		q: deps.q,
		year: deps.year,
		until: deps.until,
		page: deps.page,
		sort: deps.sort,
		pub: deps.pub
	} }),
	head: () => pageMeta({
		title: "Buscar · Diarios y revistas",
		description: "Buscar una palabra en diarios de Archive.org, revistas de Ahira y el Ibero-Amerikanisches Institut.",
		path: "/buscar"
	}),
	errorComponent: lazyRouteComponent($$splitErrorComponentImporter, "errorComponent"),
	pendingComponent: Pending$2,
	component: lazyRouteComponent($$splitComponentImporter$7, "component")
});
function Pending$2() {
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
		className: "min-h-screen",
		children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(TopBar, {}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("main", {
			className: "mx-auto max-w-6xl px-4 py-10",
			children: [
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h1", {
					className: "nameplate text-5xl",
					children: "Buscar"
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
					className: "mt-4 max-w-xl border border-rule bg-sheet px-3 py-2 text-sm text-ink",
					children: "Archive.org carga lento. No sea ansioso y espere  :)"
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
					className: "mt-6 grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4",
					children: Array.from({ length: 8 }, (_, index) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", { className: "aspect-3/4 animate-pulse border border-rule bg-sheet" }, index))
				})
			]
		})]
	});
}
var $$splitComponentImporter$6 = () => import("./guardados-DNxPJ_wa.mjs");
var Route$6 = createFileRoute("/guardados")({
	head: () => pageMeta({
		title: "Guardados · Diarios y revistas",
		description: "Ejemplares que guardaste en este navegador. No hace falta una cuenta.",
		path: "/guardados"
	}),
	component: lazyRouteComponent($$splitComponentImporter$6, "component")
});
var $$splitComponentImporter$5 = () => import("./mapa-D6hehG89.mjs");
var Route$5 = createFileRoute("/mapa")({
	head: () => pageMeta({
		title: "Mapa de la prensa argentina digitalizada · Diarios y revistas",
		description: "Mapa de la prensa argentina digitalizada: fichas que no están en Archive.org ni en Ahira, con la biblioteca que las guarda. Fuente: CONICET.",
		path: "/mapa"
	}),
	component: lazyRouteComponent($$splitComponentImporter$5, "component")
});
var $$splitComponentImporter$4 = () => import("./ahira.index-BJbYjjF4.mjs");
var Route$4 = createFileRoute("/ahira/")({
	validateSearch: (search) => ({
		q: typeof search.q === "string" ? search.q.slice(0, 80) : "",
		year: readYear(search.year)
	}),
	search: { middlewares: [stripSearchParams({
		q: "",
		year: ""
	})] },
	head: () => pageMeta({
		title: "Ahira · Diarios y revistas",
		description: "Revistas culturales argentinas de Ahira. Cada título tiene sus ejemplares y el texto para buscar una palabra.",
		path: "/ahira"
	}),
	component: lazyRouteComponent($$splitComponentImporter$4, "component")
});
var $$splitComponentImporter$3 = () => import("./ahira._slug-CqcqHFSl.mjs");
var $$splitNotFoundComponentImporter$2 = () => import("./ahira._slug-C-ZF5pkU.mjs");
var Route$3 = createFileRoute("/ahira/$slug")({
	validateSearch: (search) => ({
		q: typeof search.q === "string" ? search.q.slice(0, 80) : "",
		year: readYear(search.year),
		page: readPage(search.page),
		item: typeof search.item === "string" ? search.item.slice(0, 240) : ""
	}),
	search: { middlewares: [stripSearchParams({
		q: "",
		year: "",
		page: 1,
		item: ""
	})] },
	loaderDeps: ({ search }) => ({
		q: search.q,
		year: search.year,
		page: search.page,
		rev: 5
	}),
	staleTime: 0,
	loader: async ({ params, deps }) => {
		if (!getAhiraMag(params.slug)) throw notFound();
		try {
			return await searchAhira({ data: {
				slug: params.slug,
				q: deps.q,
				year: deps.year,
				page: deps.page
			} });
		} catch (error) {
			console.error("[ahira]", error);
			return {
				ok: false,
				message: "No se pudo leer el texto de la revista. Probá de nuevo."
			};
		}
	},
	head: ({ params }) => {
		const mag = getAhiraMag(params.slug);
		return mag ? ahiraMeta(mag) : { meta: [{ title: "Ahira" }] };
	},
	pendingComponent: Pending$1,
	notFoundComponent: lazyRouteComponent($$splitNotFoundComponentImporter$2, "notFoundComponent"),
	component: lazyRouteComponent($$splitComponentImporter$3, "component")
});
function Pending$1() {
	const mag = getAhiraMag(Route$3.useParams().slug);
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
		className: "min-h-screen",
		children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(TopBar, {}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("main", {
			className: "mx-auto max-w-6xl px-4 py-8",
			children: [
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h1", {
					className: "nameplate text-5xl",
					children: mag?.name ?? "Ahira"
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
					className: "mt-3 text-sm text-muted",
					children: "Abriendo los ejemplares…"
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
					className: "mt-6 grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4",
					children: Array.from({ length: 8 }, (_, index) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", { className: "aspect-3/4 animate-pulse border border-rule bg-sheet" }, index))
				})
			]
		})]
	});
}
var $$splitComponentImporter$2 = () => import("./iai.index-D40EQIiy.mjs");
var Route$2 = createFileRoute("/iai/")({
	head: () => pageMeta({
		title: "Instituto Ibero-Americano de Berlín · Diarios y revistas",
		description: "Revistas argentinas digitalizadas por el Ibero-Amerikanisches Institut de Berlín: teatro, novela semanal y revistas.",
		path: "/iai"
	}),
	component: lazyRouteComponent($$splitComponentImporter$2, "component")
});
var $$splitComponentImporter$1 = () => import("./iai._slug-Cn-t5HOL.mjs");
var $$splitNotFoundComponentImporter$1 = () => import("./iai._slug-XfdthL_P.mjs");
var Route$1 = createFileRoute("/iai/$slug")({
	validateSearch: (search) => ({ q: typeof search.q === "string" ? search.q.slice(0, 80) : "" }),
	search: { middlewares: [stripSearchParams({ q: "" })] },
	beforeLoad: ({ params }) => {
		const title = getIai(params.slug);
		if (!title) throw notFound();
		const dest = iaiDest(title);
		if (dest.kind === "p") throw redirect({
			to: "/p/$slug",
			params: { slug: dest.slug },
			search: {
				q: "",
				nota: "",
				year: "",
				page: 1,
				sort: "",
				item: ""
			}
		});
		if (dest.kind === "ahira") throw redirect({
			to: "/ahira/$slug",
			params: { slug: dest.slug },
			search: {
				q: "",
				year: "",
				page: 1,
				item: ""
			}
		});
		if (dest.kind === "mapa") throw redirect({ to: "/mapa" });
	},
	head: ({ params }) => {
		const title = getIai(params.slug);
		if (!title) return { meta: [{ title: "IAI" }] };
		const place = title.lugar ? `${title.lugar}. ` : "";
		const sub = title.subtitulo ? `${title.subtitulo}. ` : "";
		return pageMeta({
			title: `${title.titulo} · IAI`,
			description: `${title.titulo}. ${sub}${place}${title.anios}. ${iaiCountLabel(title.numeros)} en el Ibero-Amerikanisches Institut.`,
			path: `/iai/${title.slug}`,
			image: title.portada
		});
	},
	notFoundComponent: lazyRouteComponent($$splitNotFoundComponentImporter$1, "notFoundComponent"),
	component: lazyRouteComponent($$splitComponentImporter$1, "component")
});
var $$splitComponentImporter = () => import("./p._slug-C6xBGMOb.mjs");
var $$splitNotFoundComponentImporter = () => import("./p._slug-DGqb9wdA.mjs");
var Route = createFileRoute("/p/$slug")({
	validateSearch: (search) => ({
		q: typeof search.q === "string" ? search.q.slice(0, 80) : "",
		nota: typeof search.nota === "string" ? search.nota.slice(0, 80) : "",
		year: readYear(search.year),
		page: readPage(search.page),
		sort: search.sort === "oldest" || search.sort === "newest" || search.sort === "popular" ? search.sort : "",
		item: typeof search.item === "string" ? search.item.slice(0, 240) : ""
	}),
	search: { middlewares: [stripSearchParams({
		q: "",
		nota: "",
		year: "",
		page: 1,
		sort: "",
		item: ""
	})] },
	loaderDeps: ({ search }) => ({
		q: search.q,
		nota: search.nota,
		year: search.year,
		page: search.page,
		sort: search.sort
	}),
	loader: ({ params, deps }) => {
		const pub = getPublication(params.slug);
		if (!pub) throw notFound();
		if (deps.nota.trim().length >= 2) return searchNotes({ data: {
			scope: pub.slug,
			q: deps.nota,
			page: deps.page,
			year: deps.year
		} });
		return searchIssues({ data: {
			scope: pub.slug,
			q: deps.q,
			year: deps.year,
			page: deps.page,
			sort: deps.sort
		} });
	},
	head: ({ params }) => {
		const pub = getPublication(params.slug);
		return pub ? publicationMeta(pub) : { meta: [{ title: "Diarios y revistas" }] };
	},
	pendingComponent: Pending,
	notFoundComponent: lazyRouteComponent($$splitNotFoundComponentImporter, "notFoundComponent"),
	component: lazyRouteComponent($$splitComponentImporter, "component")
});
function Pending() {
	const pub = getPublication(Route.useParams().slug);
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
		className: "min-h-screen",
		children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(TopBar, {}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("main", {
			className: "mx-auto max-w-6xl px-4 py-8",
			children: [
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h1", {
					className: "nameplate text-5xl",
					children: pub?.masthead ?? "Buscando…"
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
					className: "mt-3 text-sm text-muted",
					children: "Buscando en el archivo. Puede tardar unos segundos."
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
					className: "mt-6 grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4",
					children: Array.from({ length: 8 }, (_, index) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", { className: "aspect-3/4 animate-pulse border border-rule bg-sheet" }, index))
				})
			]
		})]
	});
}
var IndexRoute = Route$8.update({
	id: "/",
	path: "/",
	getParentRoute: () => Route$9
});
var BuscarRoute = Route$7.update({
	id: "/buscar",
	path: "/buscar",
	getParentRoute: () => Route$9
});
var GuardadosRoute = Route$6.update({
	id: "/guardados",
	path: "/guardados",
	getParentRoute: () => Route$9
});
var MapaRoute = Route$5.update({
	id: "/mapa",
	path: "/mapa",
	getParentRoute: () => Route$9
});
var AhiraIndexRoute = Route$4.update({
	id: "/ahira/",
	path: "/ahira/",
	getParentRoute: () => Route$9
});
var AhiraSlugRoute = Route$3.update({
	id: "/ahira/$slug",
	path: "/ahira/$slug",
	getParentRoute: () => Route$9
});
var IaiIndexRoute = Route$2.update({
	id: "/iai/",
	path: "/iai/",
	getParentRoute: () => Route$9
});
var rootRouteChildren = {
	IndexRoute,
	BuscarRoute,
	GuardadosRoute,
	MapaRoute,
	AhiraSlugRoute,
	IaiSlugRoute: Route$1.update({
		id: "/iai/$slug",
		path: "/iai/$slug",
		getParentRoute: () => Route$9
	}),
	PSlugRoute: Route.update({
		id: "/p/$slug",
		path: "/p/$slug",
		getParentRoute: () => Route$9
	}),
	AhiraIndexRoute,
	IaiIndexRoute
};
var routeTree = Route$9._addFileChildren(rootRouteChildren)._addFileTypes();
var router_exports = /* @__PURE__ */ __exportAll({ getRouter: () => getRouter });
function parseSearchValue(value) {
	const trimmed = value.trim();
	if (trimmed.length >= 2 && trimmed.startsWith("\"") && trimmed.endsWith("\"")) {
		const inner = trimmed.slice(1, -1);
		if (!/^-?\d+(?:\.\d+)?$/.test(inner)) throw new Error("quoted");
	}
	return JSON.parse(value);
}
function getRouter() {
	return createRouter({
		routeTree,
		rewrite: previewPathRewrite(),
		parseSearch: parseSearchWith(parseSearchValue),
		stringifySearch: stringifySearchWith(JSON.stringify, parseSearchValue),
		defaultErrorComponent: AppErrorComponent,
		scrollRestoration: true
	});
}
//#endregion
export { Route$4 as a, isSaved as c, Route$3 as i, readSaved as l, Route as n, Route$7 as o, Route$1 as r, TopBar as s, router_exports as t, toggleSaved as u };
