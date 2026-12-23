import { i as __toESM } from "../_runtime.mjs";
import { C as require_jsx_runtime, p as useRouterState, tt as require_react } from "../_libs/@tanstack/react-router+[...].mjs";
import { t as createServerFn } from "./ssr.mjs";
import { _ as publicationForIssue, c as embedUrl, g as pageLabel, l as formatCount, o as detailsUrl, u as formatIssueDate, v as publicationType, w as searchFragment } from "./archive-CEP4cS8h.mjs";
import { t as createSsrRpc } from "./archive.functions-w6PPvop7.mjs";
import { a as ChevronLeft, i as ChevronRight, o as Bookmark, r as ExternalLink, t as X } from "../_libs/lucide-react.mjs";
import { c as isSaved, u as toggleSaved } from "./router-Dhf7hFSE.mjs";
import { t as Cover } from "./cover-DG8weNK8.mjs";
//#region node_modules/.nitro/vite/services/ssr/assets/issue-browser-HctADAKB.js
var import_react = /* @__PURE__ */ __toESM(require_react());
var import_jsx_runtime = require_jsx_runtime();
function safeId(id) {
	return /^[A-Za-z0-9][A-Za-z0-9_.-]{0,160}$/.test(id) ? id : "";
}
var locateWord = createServerFn({ method: "GET" }).validator((input) => ({
	id: safeId(String(input?.id || "")),
	q: String(input?.q || "").replace(/\//g, " ").replace(/\s+/g, " ").trim().slice(0, 80),
	excerpt: String(input?.excerpt || "").slice(0, 400)
})).handler(createSsrRpc("ad985a49ee4b4e7e39c3ad693db12c94d4353648491f968c0162342d0477e7f8"));
function NoteExcerpt({ text, className }) {
	const nodes = [];
	const marks = /\{\{\{([\s\S]*?)\}\}\}/g;
	let last = 0;
	let match;
	let key = 0;
	while (match = marks.exec(text)) {
		if (match.index > last) nodes.push(text.slice(last, match.index));
		nodes.push(/* @__PURE__ */ (0, import_jsx_runtime.jsx)("mark", {
			className: "bg-[#ffe14d] px-0.5 text-ink",
			children: match[1]
		}, key));
		key += 1;
		last = match.index + match[0].length;
	}
	if (last < text.length) nodes.push(text.slice(last));
	return /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
		className,
		children: nodes
	});
}
function Reader({ issue, savedMeta, term = "", onClose }) {
	const [saved, setSaved] = (0, import_react.useState)(false);
	const outside = issue.href || issue.pdf;
	const outsideHref = issue.href || issue.pdf || detailsUrl(issue.id);
	const outsideLabel = issue.href ? "Ahira" : issue.pdf ? "PDF" : "Archive.org";
	const label = formatIssueDate(issue.date, issue.title, issue.id);
	const leaf = pageLabel(issue.page);
	(0, import_react.useEffect)(() => {
		setSaved(isSaved(issue.id));
	}, [issue.id]);
	const closeRef = (0, import_react.useRef)(onClose);
	closeRef.current = onClose;
	(0, import_react.useEffect)(() => {
		const previous = document.body.style.overflow;
		document.body.style.overflow = "hidden";
		const onKey = (event) => {
			if (event.key === "Escape") closeRef.current();
		};
		window.addEventListener("keydown", onKey);
		return () => {
			document.body.style.overflow = previous;
			window.removeEventListener("keydown", onKey);
		};
	}, []);
	return /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
		className: "fixed inset-0 z-40 flex flex-col bg-ink/40",
		role: "presentation",
		onClick: onClose,
		children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
			role: "dialog",
			"aria-modal": "true",
			"aria-label": issue.title,
			className: "mt-auto flex h-[100dvh] w-full min-w-0 flex-col overflow-hidden bg-sheet sm:mt-6 sm:h-[calc(100dvh-1.5rem)] sm:rounded-t-sm",
			onClick: (event) => event.stopPropagation(),
			children: [
				/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "flex items-center gap-2 border-b border-rule px-3 py-2",
					children: [
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "min-w-0 flex-1",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
								className: "nameplate truncate text-xl",
								children: label
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
								className: "truncate text-xs text-muted",
								children: term.trim().length >= 2 && !issue.pdf && !outside ? "Marcada en amarillo. Abajo están las otras páginas" : leaf ? `${leaf} · ${issue.title}` : issue.title
							})]
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
							type: "button",
							className: "inline-flex min-h-11 items-center gap-1 px-2 text-sm transition-transform duration-150 ease-out active:scale-[0.96]",
							onClick: () => {
								const next = toggleSaved({
									id: issue.id,
									title: issue.title,
									slug: savedMeta.slug,
									pubName: savedMeta.pubName,
									image: savedMeta.image || issue.image,
									href: savedMeta.href || issue.href || issue.pdf
								});
								setSaved(next.some((item) => item.id === issue.id));
							},
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Bookmark, {
								className: "size-4",
								fill: saved ? "currentColor" : "none"
							}), saved ? "Guardado" : "Guardar"]
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("a", {
							href: outsideHref,
							target: "_blank",
							rel: "noreferrer",
							className: "inline-flex min-h-11 items-center gap-1 px-2 text-sm",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(ExternalLink, { className: "size-4" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
								className: "hidden sm:inline",
								children: outsideLabel
							})]
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
							type: "button",
							onClick: onClose,
							className: "inline-flex size-11 items-center justify-center transition-transform duration-150 ease-out active:scale-[0.96]",
							"aria-label": "Cerrar",
							children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(X, { className: "size-5" })
						})
					]
				}),
				issue.excerpt ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
					className: "relative z-10 max-h-20 shrink-0 overflow-hidden border-b border-rule bg-sheet px-3 py-2 text-sm leading-snug",
					children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(NoteExcerpt, { text: issue.excerpt })
				}) : null,
				issue.pdf ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("iframe", {
					title: issue.title,
					src: pdfUrl(issue.pdf, term),
					className: "min-h-0 w-full flex-1 bg-paper"
				}) : outside ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "flex-1 overflow-auto bg-paper px-4 py-6",
					children: [issue.image ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("img", {
						src: issue.image,
						alt: "",
						className: "mx-auto max-h-80 border border-rule"
					}) : null, issue.excerpt ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
						className: "mx-auto mt-4 max-w-xl text-sm leading-relaxed whitespace-pre-wrap",
						children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(NoteExcerpt, { text: issue.excerpt })
					}) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
						className: "mx-auto mt-4 max-w-xl text-sm text-muted",
						children: "Este ejemplar no tiene PDF en Ahira. El enlace abre la ficha."
					})]
				}) : term.trim().length >= 2 ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)(MarkedPage, {
					id: issue.id,
					term,
					excerpt: issue.excerpt || "",
					page: issue.page
				}) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)("iframe", {
					title: issue.title,
					src: embedUrl(issue.id, issue.page),
					className: "min-h-0 w-full flex-1 bg-paper"
				})
			]
		})
	});
}
function pdfUrl(url, term) {
	const fragment = searchFragment(term);
	if (!fragment || url.includes("#")) return url;
	return `${url}#search=${fragment}&phrase=true`;
}
function MarkedPage({ id, term, excerpt, page }) {
	const [spot, setSpot] = (0, import_react.useState)(null);
	const [leaf, setLeaf] = (0, import_react.useState)(null);
	const [failed, setFailed] = (0, import_react.useState)(false);
	const [width, setWidth] = (0, import_react.useState)(void 0);
	const scroller = (0, import_react.useRef)(null);
	const frame = (0, import_react.useRef)(null);
	const first = (0, import_react.useRef)(null);
	const natural = (0, import_react.useRef)({
		w: 0,
		h: 0
	});
	const scaleRef = (0, import_react.useRef)(1);
	(0, import_react.useEffect)(() => {
		let cancel = false;
		setSpot(null);
		setLeaf(null);
		setFailed(false);
		setWidth(void 0);
		scaleRef.current = 1;
		natural.current = {
			w: 0,
			h: 0
		};
		const timer = window.setTimeout(() => {
			cancel = true;
			setSpot({ ok: false });
		}, 15e3);
		locateWord({ data: {
			id,
			q: term,
			excerpt
		} }).then((value) => {
			if (cancel) return;
			window.clearTimeout(timer);
			setSpot(value);
			if (value.ok) setLeaf(value.page);
		}).catch(() => {
			if (!cancel) {
				window.clearTimeout(timer);
				setSpot({ ok: false });
			}
		});
		return () => {
			cancel = true;
			window.clearTimeout(timer);
		};
	}, [
		id,
		term,
		excerpt
	]);
	const ready = Boolean(spot?.ok) && leaf != null;
	const shown = spot?.ok && leaf != null ? leaf : 0;
	const onHit = Boolean(spot?.ok && leaf === spot.page);
	(0, import_react.useEffect)(() => {
		if (!spot?.ok || leaf == null) return;
		const onKey = (event) => {
			if (event.key !== "ArrowLeft" && event.key !== "ArrowRight") return;
			event.preventDefault();
			setLeaf((current) => {
				const now = current ?? spot.page;
				const next = event.key === "ArrowLeft" ? now - 1 : now + 1;
				return next < 0 || next >= spot.pages ? now : next;
			});
		};
		window.addEventListener("keydown", onKey);
		return () => window.removeEventListener("keydown", onKey);
	}, [spot, leaf]);
	(0, import_react.useEffect)(() => {
		setFailed(false);
		setWidth(void 0);
		scaleRef.current = 1;
		natural.current = {
			w: 0,
			h: 0
		};
		scroller.current?.scrollTo(0, 0);
	}, [shown]);
	(0, import_react.useEffect)(() => {
		if (!ready) return;
		const box = scroller.current;
		const sheet = frame.current;
		if (!box || !sheet) return;
		let startDist = 0;
		let startScale = 1;
		let originX = 0;
		let originY = 0;
		let pinching = false;
		let blockPan = false;
		const limits = () => {
			const nw = natural.current.w;
			const nh = natural.current.h;
			if (!nw || !nh) return {
				min: .2,
				max: 1
			};
			const fitW = box.clientWidth / nw;
			const fitH = box.clientHeight / nh;
			return {
				min: Math.min(1, Math.min(fitW, fitH)),
				max: 1
			};
		};
		const apply = (next, ox, oy, vx, vy) => {
			const nw = natural.current.w;
			if (!nw) return;
			const { min, max } = limits();
			const scale = Math.min(max, Math.max(min, next));
			scaleRef.current = scale;
			sheet.style.width = `${nw * scale}px`;
			box.scrollLeft = ox * scale - vx;
			box.scrollTop = oy * scale - vy;
		};
		const onStart = (event) => {
			if (event.touches.length !== 2) return;
			event.preventDefault();
			pinching = true;
			blockPan = false;
			const [a, b] = [event.touches[0], event.touches[1]];
			startDist = Math.hypot(a.clientX - b.clientX, a.clientY - b.clientY) || 1;
			startScale = scaleRef.current || 1;
			const rect = box.getBoundingClientRect();
			const viewX = (a.clientX + b.clientX) / 2 - rect.left;
			const viewY = (a.clientY + b.clientY) / 2 - rect.top;
			originX = (box.scrollLeft + viewX) / startScale;
			originY = (box.scrollTop + viewY) / startScale;
		};
		const onMove = (event) => {
			if (blockPan && event.touches.length < 2) {
				event.preventDefault();
				return;
			}
			if (!pinching || event.touches.length < 2) return;
			event.preventDefault();
			const [a, b] = [event.touches[0], event.touches[1]];
			const dist = Math.hypot(a.clientX - b.clientX, a.clientY - b.clientY) || 1;
			const rect = box.getBoundingClientRect();
			const viewX = (a.clientX + b.clientX) / 2 - rect.left;
			const viewY = (a.clientY + b.clientY) / 2 - rect.top;
			apply(startScale * (dist / startDist), originX, originY, viewX, viewY);
		};
		const onEnd = (event) => {
			if (event.touches.length >= 2) return;
			if (!pinching && !blockPan) return;
			pinching = false;
			blockPan = event.touches.length > 0;
			const nw = natural.current.w;
			if (nw) setWidth(nw * scaleRef.current);
		};
		box.addEventListener("touchstart", onStart, { passive: false });
		box.addEventListener("touchmove", onMove, { passive: false });
		box.addEventListener("touchend", onEnd);
		box.addEventListener("touchcancel", onEnd);
		return () => {
			box.removeEventListener("touchstart", onStart);
			box.removeEventListener("touchmove", onMove);
			box.removeEventListener("touchend", onEnd);
			box.removeEventListener("touchcancel", onEnd);
		};
	}, [ready]);
	const align = () => {
		const mark = first.current;
		const box = scroller.current;
		if (!mark || !box) return;
		const host = mark.offsetParent instanceof HTMLElement ? mark.offsetParent : mark;
		const top = host.offsetTop + mark.offsetTop - box.clientHeight * .32;
		const left = host.offsetLeft + mark.offsetLeft - Math.max(24, (box.clientWidth - mark.offsetWidth) / 2);
		box.scrollTo({
			top: Math.max(0, top),
			left: Math.max(0, left)
		});
	};
	if (!spot) return /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
		className: "px-4 py-8 text-sm text-muted",
		children: "Buscando la página…"
	});
	if (!spot.ok || failed && onHit) return /* @__PURE__ */ (0, import_jsx_runtime.jsx)("iframe", {
		title: id,
		src: embedUrl(id, page, term),
		className: "min-h-0 w-full flex-1 bg-paper"
	});
	const src = onHit ? spot.image : `${spot.prefix}${String(shown).padStart(4, "0")}${spot.suffix}`;
	const turn = (next) => {
		if (next < 0 || next >= spot.pages) return;
		setLeaf(next);
	};
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
		className: "flex min-h-0 w-full min-w-0 flex-1 flex-col",
		children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
			ref: scroller,
			className: "min-h-0 w-full min-w-0 flex-1 overflow-auto bg-paper",
			style: { touchAction: "pan-x pan-y" },
			children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				ref: frame,
				className: "relative mx-auto w-max",
				style: width ? { width } : void 0,
				children: [
					failed ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
						className: "px-4 py-8 text-sm text-muted",
						children: "Esa página no abre."
					}) : null,
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)("img", {
						src,
						alt: "",
						className: `block h-auto max-w-none ${failed ? "hidden" : ""} ${width ? "w-full" : ""}`,
						onLoad: (event) => {
							const img = event.currentTarget;
							natural.current = {
								w: img.naturalWidth,
								h: img.naturalHeight
							};
							scaleRef.current = 1;
							if (frame.current) frame.current.style.width = `${img.naturalWidth}px`;
							setWidth(img.naturalWidth);
							if (onHit) align();
						},
						onError: () => setFailed(true)
					}, shown),
					onHit ? spot.boxes.map((box, index) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)("mark", {
						ref: index === 0 ? first : void 0,
						className: "pointer-events-none absolute bg-[#ffe14d] mix-blend-multiply",
						style: {
							left: `${box.x * 100}%`,
							top: `${box.y * 100}%`,
							width: `${box.w * 100}%`,
							height: `${box.h * 100}%`
						}
					}, `${box.x}-${box.y}-${index}`)) : null
				]
			})
		}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
			className: "flex shrink-0 items-center gap-1 border-t border-rule bg-sheet px-1 py-1",
			children: [
				/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
					type: "button",
					disabled: shown <= 0,
					onClick: () => turn(shown - 1),
					className: "inline-flex min-h-11 items-center gap-1 px-2 text-sm transition-transform duration-150 ease-out active:scale-[0.96] disabled:opacity-40",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(ChevronLeft, { className: "size-4" }), "Anterior"]
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
					type: "button",
					onClick: () => turn(spot.page),
					className: "min-w-0 flex-1 text-center text-sm",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
						className: "block",
						children: [
							shown + 1,
							" / ",
							spot.pages
						]
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
						className: "block text-xs text-muted",
						children: onHit ? "Acá está la palabra" : "Volver a la palabra"
					})]
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
					type: "button",
					disabled: shown >= spot.pages - 1,
					onClick: () => turn(shown + 1),
					className: "inline-flex min-h-11 items-center gap-1 px-2 text-sm transition-transform duration-150 ease-out active:scale-[0.96] disabled:opacity-40",
					children: ["Siguiente", /* @__PURE__ */ (0, import_jsx_runtime.jsx)(ChevronRight, { className: "size-4" })]
				})
			]
		})]
	});
}
function IssueBrowser({ result, page, onPage, activeId, onOpen, onClose, fallbackSlug, fallbackName, showPub, showType, kind = "issues", emptyHint, onlyListed = false, term = "", linkTo }) {
	const hrefFor = useItemHref();
	if (!result.ok) return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
		className: "mt-6 border border-rule bg-sheet px-4 py-8",
		children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
			className: "nameplate text-3xl",
			children: "Archive no contestó"
		}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
			className: "mt-2 text-sm text-muted",
			children: result.message
		})]
	});
	const active = (result.ok ? result.items.find((item) => item.id === activeId) : void 0) ?? (!onlyListed && activeId ? {
		id: activeId,
		title: activeId,
		collections: []
	} : void 0);
	const activePub = active ? publicationForIssue(active.title, active.collections) : void 0;
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
		className: "mt-6",
		children: [
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
				className: "text-sm text-muted",
				children: [
					formatCount(result.total),
					" ",
					kind === "notes" ? result.total === 1 ? "coincidencia" : "coincidencias" : result.total === 1 ? "ejemplar" : "ejemplares",
					result.pages > 1 ? ` · página ${page} de ${formatCount(result.pages)}` : ""
				]
			}),
			result.notice ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
				className: "mt-2 max-w-xl text-sm text-muted",
				children: result.notice
			}) : null,
			result.items.length === 0 ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "mt-4 border border-rule bg-sheet px-4 py-8",
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
					className: "nameplate text-3xl",
					children: result.notice?.includes("no contestó") ? "El archivo no contestó" : result.total > 0 ? "Buscando esta página" : emptyHint?.includes("siguen") ? "Buscando en los diarios" : "Nada con esa búsqueda"
				}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
					className: "mt-2 text-sm text-muted",
					children: emptyHint ? emptyHint : kind === "notes" ? "Probá otra palabra o una frase entre comillas. Si el OCR no leyó esa nota, no va a aparecer." : "Probá otro año. Si escribiste una palabra, el archivo solo mira el título del ejemplar, no la nota."
				})]
			}) : kind === "notes" ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("ul", {
				className: "mt-4 flex flex-col gap-3",
				children: result.items.map((issue) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)("li", { children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(NoteRow, {
					issue,
					showPub,
					showType,
					href: linkTo?.(issue) || hrefFor(issue.id),
					onOpen
				}) }, issue.id))
			}) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)("ul", {
				className: "mt-4 grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4",
				children: result.items.map((issue) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)("li", { children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(IssueTile, {
					issue,
					showPub,
					showType,
					href: linkTo?.(issue) || hrefFor(issue.id),
					onOpen
				}) }, issue.id))
			}),
			result.pages > 1 ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "mt-6 flex items-center gap-3",
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
					type: "button",
					disabled: page <= 1,
					onClick: () => onPage(page - 1),
					className: "min-h-11 border border-ink px-4 text-sm transition-transform duration-150 ease-out enabled:active:scale-[0.96] disabled:opacity-40",
					children: "Anterior"
				}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
					type: "button",
					disabled: page >= result.pages,
					onClick: () => onPage(page + 1),
					className: "min-h-11 border border-ink px-4 text-sm transition-transform duration-150 ease-out enabled:active:scale-[0.96] disabled:opacity-40",
					children: "Siguiente"
				})]
			}) : null,
			active ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Reader, {
				issue: active,
				savedMeta: {
					slug: active.pubSlug || activePub?.slug || fallbackSlug,
					pubName: active.pubName || activePub?.name || fallbackName,
					image: active.image,
					href: active.href || active.pdf,
					title: active.title
				},
				onClose,
				term
			}) : null
		]
	});
}
function useItemHref() {
	const pathname = useRouterState({ select: (state) => state.location.pathname });
	const searchStr = useRouterState({ select: (state) => state.location.searchStr });
	return (id) => {
		const params = new URLSearchParams(searchStr.startsWith("?") ? searchStr.slice(1) : searchStr);
		params.set("item", id);
		const query = params.toString();
		return query ? `${pathname}?${query}` : pathname;
	};
}
function openHere(event, id, onOpen) {
	if (event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
	event.preventDefault();
	onOpen(id);
}
function NoteRow({ issue, showPub, showType, href, onOpen }) {
	const label = formatIssueDate(issue.date, issue.title, issue.id);
	const pub = showPub ? publicationForIssue(issue.title, issue.collections) : void 0;
	const name = showPub ? issue.pubName || pub?.name : void 0;
	const kind = showType ? publicationType(issue) : "";
	const leaf = pageLabel(issue.page);
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("a", {
		href,
		onClick: (event) => openHere(event, issue.id, onOpen),
		className: "flex w-full gap-3 border border-ink/15 bg-sheet p-2 text-left transition-transform duration-200 ease-out hover:-translate-y-0.5 active:scale-[0.96]",
		children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
			className: "w-16 shrink-0 overflow-hidden border border-rule bg-paper sm:w-20",
			children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Cover, {
				id: issue.image ? "" : issue.id,
				src: issue.image,
				alt: "",
				initial: label,
				className: "aspect-3/4 w-full object-cover object-top"
			})
		}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
			className: "min-w-0 flex-1 py-1 pr-1",
			children: [
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
					className: "nameplate block text-2xl leading-none",
					children: label
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
					className: "mt-1 block text-xs text-muted",
					children: [
						kind ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: kind }) : null,
						kind && name ? " · " : "",
						name ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
							className: "text-stamp",
							children: name
						}) : null,
						issue.title.toLocaleLowerCase("es") !== label.toLocaleLowerCase("es") ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(import_jsx_runtime.Fragment, { children: [kind || name ? " · " : "", issue.title] }) : null,
						leaf ? ` · ${leaf}` : ""
					]
				}),
				issue.excerpt ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
					className: "mt-2 line-clamp-4 block text-sm leading-snug",
					children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(NoteExcerpt, { text: issue.excerpt })
				}) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
					className: "mt-2 line-clamp-2 block text-xs text-muted",
					children: issue.title
				})
			]
		})]
	});
}
function IssueTile({ issue, showPub, showType, href, onOpen }) {
	const label = formatIssueDate(issue.date, issue.title, issue.id);
	const pub = showPub ? publicationForIssue(issue.title, issue.collections) : void 0;
	const name = showPub ? issue.pubName || pub?.name : void 0;
	const kind = showType ? publicationType(issue) : "";
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("a", {
		href,
		onClick: (event) => openHere(event, issue.id, onOpen),
		className: "flex h-full w-full flex-col border border-ink/15 bg-sheet p-2 text-left transition-transform duration-200 ease-out hover:-translate-y-0.5 active:scale-[0.96]",
		children: [
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
				className: "aspect-3/4 overflow-hidden border border-rule bg-paper",
				children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Cover, {
					id: issue.image ? "" : issue.id,
					src: issue.image,
					alt: "",
					initial: label,
					className: "h-full w-full object-cover object-top"
				})
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
				className: "nameplate mt-2 text-lg leading-tight",
				children: label
			}),
			kind ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
				className: "mt-1 text-xs text-muted",
				children: kind
			}) : null,
			name ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
				className: "mt-1 text-xs text-stamp",
				children: name
			}) : null,
			!name && issue.title.toLocaleLowerCase("es") !== label.toLocaleLowerCase("es") ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
				className: "mt-1 line-clamp-2 text-xs text-muted",
				children: issue.title
			}) : null
		]
	});
}
//#endregion
export { IssueBrowser as t };
