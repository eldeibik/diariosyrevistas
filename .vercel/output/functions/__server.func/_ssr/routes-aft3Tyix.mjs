import { i as __toESM } from "../_runtime.mjs";
import { C as require_jsx_runtime, b as Link, tt as require_react, x as useNavigate } from "../_libs/@tanstack/react-router+[...].mjs";
import { t as ahiraMags } from "./ahira-DaOZw7E_.mjs";
import { E as sections, O as tagFilters, S as readYear, f as norm, l as formatCount, s as editionSum, y as publications } from "./archive-CEP4cS8h.mjs";
import { c as iaiTitles } from "./iai-DaEKaBU3.mjs";
import { s as TopBar } from "./router-Dhf7hFSE.mjs";
import { t as AhiraCard } from "./ahira-card-ENCR4qYK.mjs";
import { t as catalogChoices } from "./catalog-CqNI3scy.mjs";
import { t as IaiCard } from "./iai-card-kiAwJ7ef.mjs";
import { t as PubCard } from "./pub-card-DCg5ke9d.mjs";
import { t as mapOnly } from "./prensa-mapa-CHBcaGhD.mjs";
//#region node_modules/.nitro/vite/services/ssr/assets/routes-aft3Tyix.js
var import_react = /* @__PURE__ */ __toESM(require_react());
var import_jsx_runtime = require_jsx_runtime();
function shortTitle(title) {
	return title.split(/\s[:：]\s|\.\s/)[0];
}
function MapCard({ item }) {
	const name = shortTitle(item.title);
	const [failed, setFailed] = (0, import_react.useState)(false);
	const image = item.image && !failed ? item.image : "";
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("a", {
		href: item.url,
		target: "_blank",
		rel: "noreferrer",
		className: "shelf-card group flex min-w-0 flex-col border border-ink/15 bg-sheet p-1.5 transition-transform duration-200 ease-out hover:-translate-y-0.5 active:scale-[0.96]",
		children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
			className: "h-16 overflow-hidden border border-rule bg-paper",
			children: image ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("img", {
				src: image,
				alt: "",
				loading: "lazy",
				decoding: "async",
				onError: () => setFailed(true),
				className: "h-full w-full object-cover object-top"
			}) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
				className: "flex h-full items-end px-1.5 pb-1 text-[10px] tracking-widest text-muted uppercase",
				children: item.city
			})
		}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("h2", {
			className: "nameplate mt-1 line-clamp-2 text-sm leading-tight",
			children: name
		})]
	});
}
function Home() {
	const navigate = useNavigate();
	const [q, setQ] = (0, import_react.useState)("");
	const [year, setYear] = (0, import_react.useState)("");
	const [until, setUntil] = (0, import_react.useState)("");
	const [pub, setPub] = (0, import_react.useState)("");
	const [sort, setSort] = (0, import_react.useState)("");
	const [shelf, setShelf] = (0, import_react.useState)("todos");
	const query = q.trim();
	const filtered = (0, import_react.useMemo)(() => {
		const needle = norm(query);
		return publications.filter((item) => {
			if (shelf === "ahira" || shelf === "mapa" || shelf === "iai") return false;
			if (shelf !== "todos" && !item.tags.includes(shelf)) return false;
			if (needle.length < 2) return true;
			return norm([
				item.name,
				item.masthead,
				item.city,
				item.blurb,
				item.years,
				item.rhythm,
				...item.aka
			].join(" ")).includes(needle);
		});
	}, [query, shelf]);
	const ahiraFiltered = (0, import_react.useMemo)(() => {
		if (shelf !== "todos" && shelf !== "ahira") return [];
		const needle = norm(query);
		if (needle.length < 2) return ahiraMags;
		return ahiraMags.filter((mag) => norm(`${mag.name} ${mag.years} ${mag.blurb}`).includes(needle));
	}, [query, shelf]);
	const iaiFiltered = (0, import_react.useMemo)(() => {
		if (shelf !== "todos" && shelf !== "iai") return [];
		const needle = norm(query);
		if (needle.length < 2) return iaiTitles;
		return iaiTitles.filter((title) => norm(`${title.titulo} ${title.subtitulo || ""} ${title.lugar || ""} ${title.anios}`).includes(needle));
	}, [query, shelf]);
	const mapFiltered = (0, import_react.useMemo)(() => {
		if (shelf !== "todos" && shelf !== "mapa") return [];
		const needle = norm(query);
		if (needle.length < 2) return mapOnly;
		return mapOnly.filter((item) => norm(`${item.title} ${item.city} ${item.institution} ${item.years} ${item.note}`).includes(needle));
	}, [query, shelf]);
	const grouped = shelf === "todos" && query.length < 2;
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
		className: "min-h-screen",
		children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(TopBar, {}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("main", {
			className: "mx-auto max-w-6xl px-4 pb-12",
			children: [
				/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "py-4",
					children: [
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
							className: "text-xs tracking-widest text-stamp uppercase",
							children: "Hemeroteca argentina"
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h1", {
							className: "nameplate mt-1 text-4xl sm:text-5xl",
							children: "El archivo de diarios y revistas"
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
							className: "mt-2 text-sm text-muted",
							children: [
								publications.length,
								" en Archive.org · ",
								formatCount(editionSum()),
								" ediciones · ",
								ahiraMags.length,
								" ",
								"de Ahira ·",
								" ",
								/* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Link, {
									to: "/iai",
									className: "underline",
									children: [iaiTitles.length, " del IAI"]
								})
							]
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
							className: "mt-2 text-sm",
							children: [
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Link, {
									to: "/mapa",
									className: "underline",
									children: "Mapa de la prensa argentina digitalizada"
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
									className: "text-muted",
									children: [
										" · ",
										mapOnly.length,
										" que no están en Archive.org ni en Ahira. "
									]
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)("a", {
									href: "https://ri.conicet.gov.ar/handle/11336/298512",
									target: "_blank",
									rel: "noreferrer",
									className: "underline",
									children: "Sale de este trabajo del CONICET"
								}),
								"."
							]
						})
					]
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("form", {
					method: "get",
					action: "/buscar",
					className: "border border-ink bg-sheet p-3",
					onSubmit: (event) => {
						event.preventDefault();
						const text = query;
						const typedYear = readYear(year);
						const typedUntil = readYear(until);
						const onlyYear = /^(18|19|20)\d{2}$/.test(text);
						const yearValue = typedYear || (onlyYear ? text : "");
						const qText = yearValue && text === yearValue ? "" : text;
						if (qText.length < 2 && !yearValue && !typedUntil && !pub) return;
						if (pub.startsWith("ahira:") && qText.length >= 2) {
							navigate({
								to: "/ahira/$slug",
								params: { slug: pub.slice(6) },
								search: {
									q: qText,
									year: yearValue,
									page: 1,
									item: ""
								}
							});
							return;
						}
						if (pub && qText.length >= 2) {
							navigate({
								to: "/p/$slug",
								params: { slug: pub },
								search: {
									q: "",
									nota: qText,
									year: yearValue,
									page: 1,
									sort: "",
									item: ""
								}
							});
							return;
						}
						navigate({
							to: "/buscar",
							search: {
								q: qText.length >= 2 ? qText : "",
								year: yearValue,
								until: typedUntil,
								page: 1,
								sort,
								pub,
								item: ""
							}
						});
					},
					children: [
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "grid grid-cols-2 gap-3 sm:grid-cols-[minmax(0,1fr)_6.5rem_6.5rem_auto]",
							children: [
								/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("label", {
									className: "col-span-2 block sm:col-span-1",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
										className: "text-xs tracking-widest text-muted uppercase",
										children: "Palabra"
									}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
										name: "q",
										value: q,
										onChange: (event) => setQ(event.target.value),
										className: "mt-1 h-12 w-full border border-ink bg-paper px-3 text-base outline-none"
									})]
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("label", {
									className: "block",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
										className: "text-xs tracking-widest text-muted uppercase",
										children: "Desde"
									}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
										name: "year",
										value: year,
										inputMode: "numeric",
										onChange: (event) => setYear(event.target.value.replace(/\D/g, "").slice(0, 4)),
										className: "mt-1 h-12 w-full border border-ink bg-paper px-3 text-base outline-none"
									})]
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("label", {
									className: "block",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
										className: "text-xs tracking-widest text-muted uppercase",
										children: "Hasta"
									}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
										name: "until",
										value: until,
										inputMode: "numeric",
										onChange: (event) => setUntil(event.target.value.replace(/\D/g, "").slice(0, 4)),
										className: "mt-1 h-12 w-full border border-ink bg-paper px-3 text-base outline-none"
									})]
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
									type: "submit",
									className: "col-span-2 h-12 bg-ink px-4 text-sm text-paper transition-transform duration-150 ease-out active:scale-[0.96] sm:col-span-1 sm:self-end",
									children: "Buscar"
								})
							]
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "mt-3 grid gap-3 sm:grid-cols-2",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("label", {
								className: "block min-w-0",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
									className: "text-xs tracking-widest text-muted uppercase",
									children: "Publicación"
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("select", {
									name: "pub",
									value: pub,
									onChange: (event) => setPub(event.target.value),
									className: "mt-1 h-12 w-full border border-ink bg-paper px-3 text-base outline-none",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
										value: "",
										children: "Todas"
									}), catalogChoices().map((item) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
										value: item.id,
										children: item.name
									}, item.id))]
								})]
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("label", {
								className: "block",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
									className: "text-xs tracking-widest text-muted uppercase",
									children: "Orden"
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("select", {
									value: sort || "newest",
									onChange: (event) => {
										const value = event.target.value;
										setSort(value === "newest" ? "" : value);
									},
									className: "mt-1 h-12 w-full border border-ink bg-paper px-3 text-base outline-none",
									children: [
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
							})]
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "mt-3 flex flex-wrap gap-2",
							children: [
								tagFilters.map((item) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)(FilterChip, {
									active: shelf === item.id,
									label: item.label,
									onClick: () => setShelf(item.id)
								}, item.id)),
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)(FilterChip, {
									active: shelf === "ahira",
									label: "Ahira",
									onClick: () => setShelf("ahira")
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)(FilterChip, {
									active: shelf === "iai",
									label: "IAI",
									onClick: () => setShelf("iai")
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)(FilterChip, {
									active: shelf === "mapa",
									label: "Mapa",
									onClick: () => setShelf("mapa")
								})
							]
						})
					]
				}),
				filtered.length === 0 && ahiraFiltered.length === 0 && iaiFiltered.length === 0 && mapFiltered.length === 0 ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "mt-6 border border-rule bg-sheet px-4 py-6",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
						className: "nameplate text-2xl",
						children: "No está en el mostrador."
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
						className: "mt-2 max-w-lg text-sm text-muted",
						children: [
							"Ninguna cabecera coincide",
							query ? ` con «${query}»` : "",
							". Clarín, Para Ti y varias revistas casi no fueron subidas a Archive.org."
						]
					})]
				}) : null,
				filtered.length > 0 && grouped ? sections.map((section) => {
					const items = filtered.filter((item) => item.section === section.id);
					if (!items.length) return null;
					return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("section", {
						className: "mt-6",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h2", {
							className: "nameplate text-xl",
							children: section.title
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
							className: "mt-2 grid grid-cols-3 gap-2 sm:grid-cols-4 lg:grid-cols-6",
							children: items.map((item) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)(PubCard, {
								pub: item,
								compact: true
							}, item.slug))
						})]
					}, section.id);
				}) : null,
				filtered.length > 0 && !grouped ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("section", {
					className: "mt-6",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
						className: "mb-2 text-sm text-muted",
						children: [
							filtered.length,
							" ",
							filtered.length === 1 ? "publicación" : "publicaciones"
						]
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
						className: "grid grid-cols-3 gap-2 sm:grid-cols-4 lg:grid-cols-6",
						children: filtered.map((item) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)(PubCard, {
							pub: item,
							compact: true
						}, item.slug))
					})]
				}) : null,
				ahiraFiltered.length ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("section", {
					className: "mt-6",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "mb-2 flex items-baseline justify-between gap-3",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h2", {
							className: "nameplate text-xl",
							children: "Ahira"
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Link, {
							to: "/ahira",
							search: {
								q: query.length >= 2 ? query : "",
								year: ""
							},
							className: "text-sm text-stamp",
							children: [ahiraFiltered.length, " revistas"]
						})]
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
						className: "grid grid-cols-3 gap-2 sm:grid-cols-4 lg:grid-cols-6",
						children: ahiraFiltered.map((mag) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)(AhiraCard, {
							mag,
							compact: true
						}, mag.slug))
					})]
				}) : null,
				iaiFiltered.length ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("section", {
					className: "mt-6",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "mb-2 flex items-baseline justify-between gap-3",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h2", {
							className: "nameplate text-xl",
							children: "Ibero-Amerikanisches Institut"
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Link, {
							to: "/iai",
							className: "text-sm text-stamp",
							children: [iaiFiltered.length, " revistas"]
						})]
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
						className: "grid grid-cols-3 gap-2 sm:grid-cols-4 lg:grid-cols-6",
						children: iaiFiltered.map((title) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)(IaiCard, {
							title,
							compact: true
						}, title.slug))
					})]
				}) : null,
				mapFiltered.length ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("section", {
					className: "mt-6",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "mb-2 flex items-baseline justify-between gap-3",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h2", {
							className: "nameplate text-xl",
							children: "Mapa de la prensa argentina digitalizada"
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Link, {
							to: "/mapa",
							className: "text-sm text-stamp",
							children: mapFiltered.length
						})]
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
						className: "grid grid-cols-3 gap-2 sm:grid-cols-4 lg:grid-cols-6",
						children: mapFiltered.map((item) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)(MapCard, { item }, `${item.title}|${item.url}`))
					})]
				}) : null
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
export { Home as component };
