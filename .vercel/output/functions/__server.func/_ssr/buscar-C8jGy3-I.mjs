import { i as __toESM } from "../_runtime.mjs";
import { C as require_jsx_runtime, b as Link, tt as require_react, x as useNavigate } from "../_libs/@tanstack/react-router+[...].mjs";
import { n as getAhiraMag, t as ahiraMags } from "./ahira-DaOZw7E_.mjs";
import { D as sharesNoteIndex, d as getPublication, f as norm, l as formatCount, y as publications } from "./archive-CEP4cS8h.mjs";
import { c as iaiTitles } from "./iai-DaEKaBU3.mjs";
import { o as Route$7, s as TopBar } from "./router-Dhf7hFSE.mjs";
import { t as IssueBrowser } from "./issue-browser-HctADAKB.mjs";
import { t as AhiraCard } from "./ahira-card-ENCR4qYK.mjs";
import { t as catalogChoices } from "./catalog-CqNI3scy.mjs";
import { t as IaiCard } from "./iai-card-kiAwJ7ef.mjs";
import { t as IaiHits } from "./iai-hits-ZxGe2brI.mjs";
import { t as PubCard } from "./pub-card-DCg5ke9d.mjs";
//#region node_modules/.nitro/vite/services/ssr/assets/buscar-C8jGy3-I.js
var import_react = /* @__PURE__ */ __toESM(require_react());
var import_jsx_runtime = require_jsx_runtime();
function wordHref(issue, q, year) {
	if (q.trim().length < 2) return null;
	const slug = issue.pubSlug || "";
	if (slug.startsWith("ahira:")) {
		const params = new URLSearchParams({
			q,
			page: "1",
			item: issue.id
		});
		if (year) params.set("year", year);
		return `/ahira/${slug.slice(6)}?${params}`;
	}
	if (!slug || !getPublication(slug)) return null;
	const params = new URLSearchParams({
		nota: q,
		page: "1",
		item: issue.id
	});
	if (year) params.set("year", year);
	return `/p/${slug}?${params}`;
}
function SearchPage() {
	const search = Route$7.useSearch();
	const { result, facets } = Route$7.useLoaderData();
	const navigate = useNavigate({ from: Route$7.fullPath });
	const notes = search.q.trim().length >= 2;
	const named = (0, import_react.useMemo)(() => {
		const needle = norm(search.q.trim());
		if (needle.length < 2) return {
			pubs: [],
			ahira: [],
			iai: []
		};
		return {
			pubs: publications.filter((pub) => norm([
				pub.name,
				pub.masthead,
				pub.city,
				...pub.aka
			].join(" ")).includes(needle)),
			ahira: ahiraMags.filter((mag) => norm(`${mag.name} ${mag.years}`).includes(needle)),
			iai: iaiTitles.filter((title) => norm(`${title.titulo} ${title.subtitulo || ""}`).includes(needle))
		};
	}, [search.q]);
	const idle = !notes && !search.year && !search.until && !search.pub;
	const choices = (0, import_react.useMemo)(() => catalogChoices(), []);
	const ficha = publications.filter((pub) => !sharesNoteIndex(pub.query)).map((pub) => pub.name);
	const chosen = search.pub.startsWith("ahira:") ? getAhiraMag(search.pub.slice(6))?.name : getPublication(search.pub)?.name;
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
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h1", {
					className: "nameplate mt-2 text-5xl",
					children: "Buscar"
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
					className: "mt-3 max-w-xl text-sm text-muted",
					children: "Una palabra busca en los diarios, en Ahira y en el IAI de Berlín. Si la escribís entre comillas, tiene que aparecer junta. Los diarios y Ahira salen primero; el IAI se suma después."
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
					className: "mt-4 max-w-xl border border-rule bg-sheet px-3 py-2 text-sm text-ink",
					children: "Archive.org carga lento. No sea ansioso y espere  :)"
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("form", {
					className: "mt-6 grid grid-cols-2 gap-3 sm:grid-cols-[6.5rem_6.5rem_minmax(0,1fr)_12rem]",
					onSubmit: (event) => {
						event.preventDefault();
						const data = new FormData(event.currentTarget);
						const q = String(data.get("q") || "");
						const year = String(data.get("year") || "");
						const until = String(data.get("until") || "");
						const pub = String(data.get("pub") || "");
						const word = q.trim();
						if (pub.startsWith("ahira:") && word.length >= 2) {
							navigate({
								to: "/ahira/$slug",
								params: { slug: pub.slice(6) },
								search: {
									q: word,
									year,
									page: 1,
									item: ""
								}
							});
							return;
						}
						if (pub && word.length >= 2 && getPublication(pub)) {
							navigate({
								to: "/p/$slug",
								params: { slug: pub },
								search: {
									q: "",
									nota: word,
									year,
									page: 1,
									sort: "",
									item: ""
								}
							});
							return;
						}
						go({
							q,
							year,
							until,
							pub,
							sort: search.sort
						});
					},
					children: [
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("label", {
							className: "col-span-2 block sm:col-span-4",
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
								children: "Desde"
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
								children: "Hasta"
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
								name: "until",
								inputMode: "numeric",
								defaultValue: search.until,
								className: "mt-1 h-12 w-full border border-ink bg-sheet px-3 text-base outline-none"
							})]
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("label", {
							className: "col-span-2 block sm:col-span-1",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
								className: "text-xs tracking-widest text-muted uppercase",
								children: "Publicación"
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("select", {
								name: "pub",
								defaultValue: search.pub,
								className: "mt-1 h-12 w-full border border-ink bg-sheet px-3 text-base outline-none",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
									value: "",
									children: "Todas"
								}), choices.map((item) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
									value: item.id,
									children: item.name
								}, item.id))]
							})]
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("label", {
							className: "col-span-2 block sm:col-span-1",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
								className: "text-xs tracking-widest text-muted uppercase",
								children: "Orden"
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("select", {
								value: notes ? search.sort : search.sort || "newest",
								onChange: (event) => {
									const value = event.target.value;
									const sort = !notes && value === "newest" ? "" : value === "newest" ? "newest" : value;
									if (sort === search.sort) return;
									go({ sort });
								},
								className: "mt-1 h-12 w-full border border-ink bg-sheet px-3 text-base outline-none",
								children: [
									notes ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
										value: "",
										children: "Mejor coincidencia"
									}) : null,
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
										value: "newest",
										children: "Fecha, más nuevos"
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
										value: "oldest",
										children: "Fecha, más viejos"
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
										value: "type",
										children: "Tipo de publicación"
									})
								]
							})]
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "col-span-2 flex gap-3 sm:col-span-4",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
								type: "submit",
								className: "min-h-11 bg-ink px-4 text-sm text-paper transition-transform duration-150 ease-out active:scale-[0.96]",
								children: "Buscar"
							}), search.q || search.year || search.until || search.pub ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
								type: "button",
								className: "min-h-11 px-2 text-sm text-muted",
								onClick: () => go({
									q: "",
									year: "",
									until: "",
									pub: ""
								}),
								children: "Limpiar"
							}) : null]
						})
					]
				}, `${search.q}|${search.year}|${search.until}|${search.pub}`),
				idle ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
					className: "mt-8 text-sm text-muted",
					children: "Escribí una palabra, un año, o elegí una publicación."
				}) : /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(import_jsx_runtime.Fragment, { children: [
					notes && (named.pubs.length > 0 || named.ahira.length > 0 || named.iai.length > 0) ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "mt-6",
						children: [
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
								className: "text-xs tracking-widest text-muted uppercase",
								children: "Publicaciones"
							}),
							named.pubs.length ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
								className: "mt-2 grid grid-cols-3 gap-2 sm:grid-cols-4 lg:grid-cols-6",
								children: named.pubs.map((pub) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)(PubCard, {
									pub,
									compact: true
								}, pub.slug))
							}) : null,
							named.ahira.length ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
								className: "mt-2 grid grid-cols-3 gap-2 sm:grid-cols-4 lg:grid-cols-6",
								children: named.ahira.map((mag) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)(AhiraCard, {
									mag,
									compact: true
								}, mag.slug))
							}) : null,
							named.iai.length ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
								className: "mt-2 grid grid-cols-3 gap-2 sm:grid-cols-4 lg:grid-cols-6",
								children: named.iai.map((title) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)(IaiCard, {
									title,
									compact: true
								}, title.slug))
							}) : null
						]
					}) : null,
					notes && facets.length ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "mt-6",
						children: [
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
								className: "text-xs tracking-widest text-muted uppercase",
								children: "Aparece en"
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "mt-2 flex max-h-52 flex-wrap gap-2 overflow-y-auto",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(FilterChip, {
									active: !search.pub,
									label: "Todas",
									onClick: () => go({ pub: "" })
								}), facets.map((facet) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)(FilterChip, {
									active: search.pub === facet.id,
									label: `${facet.name} ${formatCount(facet.count)}`,
									onClick: () => {
										if (facet.id.startsWith("ahira:")) {
											navigate({
												to: "/ahira/$slug",
												params: { slug: facet.id.slice(6) },
												search: {
													q: search.q,
													year: search.year,
													page: 1,
													item: ""
												}
											});
											return;
										}
										navigate({
											to: "/p/$slug",
											params: { slug: facet.id },
											search: {
												q: "",
												nota: search.q,
												year: search.year,
												page: 1,
												sort: "",
												item: ""
											}
										});
									}
								}, facet.id))]
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
								className: "mt-2 max-w-xl text-sm text-muted",
								children: "El número es cuántos ejemplares traen esa palabra. En Ahira mira el sumario y el texto. En Archive.org, la colección entera."
							})
						]
					}) : null,
					notes && !search.pub && ficha.length ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
						className: "mt-3 max-w-xl text-sm text-muted",
						children: [
							"Estas se buscan desde su ficha, porque no tienen una colección única: ",
							ficha.join(", "),
							"."
						]
					}) : null,
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)(IssueBrowser, {
						result,
						page: search.page,
						onPage: (page) => void navigate({ search: (prev) => ({
							...prev,
							page
						}) }),
						activeId: search.item,
						onOpen: (id) => {
							if (notes && result.ok) {
								const slug = result.items.find((item) => item.id === id)?.pubSlug || "";
								if (slug.startsWith("ahira:")) {
									navigate({
										to: "/ahira/$slug",
										params: { slug: slug.slice(6) },
										search: {
											q: search.q,
											year: search.year,
											page: 1,
											item: id
										}
									});
									return;
								}
								if (slug && getPublication(slug)) {
									navigate({
										to: "/p/$slug",
										params: { slug },
										search: {
											q: "",
											nota: search.q,
											year: search.year,
											page: 1,
											sort: "",
											item: id
										}
									});
									return;
								}
							}
							navigate({ search: (prev) => ({
								...prev,
								item: id
							}) });
						},
						onClose: () => void navigate({ search: (prev) => ({
							...prev,
							item: ""
						}) }),
						fallbackSlug: search.pub,
						fallbackName: chosen || "Diarios y revistas",
						showPub: !search.pub,
						showType: search.sort === "type",
						kind: notes ? "notes" : "issues",
						term: notes ? search.q : "",
						linkTo: (issue) => wordHref(issue, search.q, search.year),
						emptyHint: result.ok && result.notice?.includes("no contestó") ? "No es que no esté: el índice de Archive.org no llegó a responder. Probá de nuevo." : notes ? search.pub ? `Nada de ${chosen || "esa publicación"} con esa palabra.` : "Nada en los diarios ni en Ahira." : void 0,
						onlyListed: true
					}),
					notes ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)(IaiHits, { q: search.q }) : null
				] })
			]
		})]
	});
}
function FilterChip({ active, label, onClick }) {
	return /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
		type: "button",
		onClick,
		className: `min-h-11 max-w-full border px-2 text-left text-sm leading-snug break-words whitespace-normal transition-transform duration-150 ease-out active:scale-[0.96] ${active ? "border-stamp bg-stamp/10 text-ink" : "border-rule text-muted"}`,
		children: label
	});
}
//#endregion
export { SearchPage as component };
