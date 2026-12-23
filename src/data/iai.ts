import raw from "./iai.json";

export type IaiTitle = {
  slug: string;
  pi: string;
  titulo: string;
  subtitulo: string | null;
  lugar: string | null;
  anios: string;
  tipo: string;
  numeros: number;
  url: string;
  portada: string;
  estado: string;
  en_sitio: string | null;
};

export type IaiKind = "teatro" | "revista";

export type IaiDest =
  | { kind: "self" }
  | { kind: "p"; slug: string }
  | { kind: "ahira"; slug: string }
  | { kind: "mapa" };

export const iaiTitles: IaiTitle[] = (raw as IaiTitle[])
  .slice()
  .sort((a, b) => b.numeros - a.numeros || a.titulo.localeCompare(b.titulo, "es"));

const bySlug = new Map(iaiTitles.map((title) => [title.slug, title]));
const byPi = new Map(iaiTitles.map((title) => [title.pi, title]));

export function getIai(slug: string): IaiTitle | undefined {
  return bySlug.get(slug);
}

export function getIaiByPi(pi: string): IaiTitle | undefined {
  return byPi.get(pi);
}

export function iaiDest(title: IaiTitle): IaiDest {
  if (title.estado !== "en sitio" || !title.en_sitio) return { kind: "self" };
  let mapa = false;
  for (const part of title.en_sitio.split(";")) {
    const text = part.trim();
    const pub = /^\/p\/([a-z0-9-]+)/.exec(text);
    if (pub) return { kind: "p", slug: pub[1] };
    const mag = /^\/ahira\/([a-z0-9-]+)/.exec(text);
    if (mag) return { kind: "ahira", slug: mag[1] };
    if (text.startsWith("/mapa")) mapa = true;
  }
  return mapa ? { kind: "mapa" } : { kind: "self" };
}

export function iaiKind(type: string): IaiKind {
  return type.includes("teatro") ? "teatro" : "revista";
}

export function iaiSpan(years: string): { from: number; to: number } | null {
  const found = years.match(/\d{4}/g);
  if (!found?.length) return null;
  const from = Number(found[0]);
  const to = Number(found[found.length - 1]);
  if (from < 1700 || to > 2100 || to < from) return null;
  return { from, to };
}

export function iaiDecades(): number[] {
  const decades = new Set<number>();
  for (const title of iaiTitles) {
    const span = iaiSpan(title.anios);
    if (!span) continue;
    for (let decade = Math.floor(span.from / 10) * 10; decade <= span.to; decade += 10) decades.add(decade);
  }
  return [...decades].sort((a, b) => a - b);
}

export function iaiCountLabel(count: number): string {
  return count === 1 ? "1 número" : `${count} números`;
}
