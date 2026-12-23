import { t as ahiraMags } from "./ahira-DaOZw7E_.mjs";
import { y as publications } from "./archive-CEP4cS8h.mjs";
//#region node_modules/.nitro/vite/services/ssr/assets/catalog-CqNI3scy.js
var rows = [...publications.map((pub) => ({
	id: pub.slug,
	name: pub.name
})), ...ahiraMags.map((mag) => ({
	id: `ahira:${mag.slug}`,
	name: mag.name
}))];
var nameCount = /* @__PURE__ */ new Map();
for (const row of rows) nameCount.set(row.name, (nameCount.get(row.name) ?? 0) + 1);
var labels = /* @__PURE__ */ new Map();
for (const row of rows) {
	const clash = (nameCount.get(row.name) ?? 0) > 1 && row.id.startsWith("ahira:");
	labels.set(row.id, clash ? `${row.name} · Ahira` : row.name);
}
var choices = [...labels.entries()].map(([id, name]) => ({
	id,
	name
})).sort((a, b) => a.name.localeCompare(b.name, "es"));
function catalogChoices() {
	return choices;
}
function catalogLabel(id) {
	return labels.get(id) ?? id;
}
//#endregion
export { catalogLabel as n, catalogChoices as t };
