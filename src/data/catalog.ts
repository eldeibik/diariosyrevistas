import { ahiraMags } from "@/data/ahira";
import { americaleeTitles } from "@/data/americalee";
import { iaiDest, iaiTitles } from "@/data/iai";
import { publications } from "@/data/publications";

export type CatalogChoice = {
  id: string;
  name: string;
};

const rows: CatalogChoice[] = [
  ...publications.map((pub) => ({ id: pub.slug, name: pub.name })),
  ...ahiraMags.map((mag) => ({ id: `ahira:${mag.slug}`, name: mag.name })),
  ...iaiTitles
    .filter((title) => {
      const dest = iaiDest(title);
      return dest.kind === "self" || dest.kind === "mapa";
    })
    .map((title) => ({ id: `iai:${title.slug}`, name: title.titulo })),
  ...americaleeTitles.map((title) => ({ id: `americalee:${title.slug}`, name: title.titulo })),
];

const nameCount = new Map<string, number>();
for (const row of rows) nameCount.set(row.name, (nameCount.get(row.name) ?? 0) + 1);

const labels = new Map<string, string>();
for (const row of rows) {
  const clash = (nameCount.get(row.name) ?? 0) > 1;
  if (clash && row.id.startsWith("ahira:")) labels.set(row.id, `${row.name} · Ahira`);
  else if (clash && row.id.startsWith("iai:")) labels.set(row.id, `${row.name} · IAI`);
  else if (clash && row.id.startsWith("americalee:")) labels.set(row.id, `${row.name} · AméricaLee`);
  else labels.set(row.id, row.name);
}

const choices: CatalogChoice[] = [...labels.entries()]
  .map(([id, name]) => ({ id, name }))
  .sort((a, b) => a.name.localeCompare(b.name, "es"));

export function catalogChoices(): CatalogChoice[] {
  return choices;
}

export function catalogLabel(id: string): string {
  return labels.get(id) ?? id;
}
