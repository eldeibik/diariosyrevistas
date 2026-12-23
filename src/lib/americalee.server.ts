import type { AleLine } from "@/lib/americalee.functions";
import indices from "@/data/americalee-indices.json";
import { americaleeTitles } from "@/data/americalee";
import { norm } from "@/data/publications";

const CAP = 240;

type Ready = { slug: string; magazine: string; lines: string[]; folded: string[] };

let ready: Ready[] | null = null;

function noise(line: string): boolean {
  const folded = norm(line);
  if (folded.length < 8) return true;
  if (folded.startsWith("americalee")) return true;
  if (folded.startsWith("www.")) return true;
  if (folded.startsWith("centro de documentacion")) return true;
  if (folded.startsWith("fray luis beltran")) return true;
  if (folded.startsWith("contacto:")) return true;
  if (folded.startsWith("issn")) return true;
  return false;
}

function library(): Ready[] {
  if (ready) return ready;
  const pages = indices as Record<string, string>;
  ready = americaleeTitles.map((title) => {
    const lines = (pages[String(title.id)] || "")
      .replace(/\f/g, "\n")
      .split(/\n/)
      .map((line) => line.replace(/\s+/g, " ").trim())
      .filter((line) => line && !noise(line));
    return { slug: title.slug, magazine: title.titulo, lines, folded: lines.map((line) => norm(line)) };
  });
  return ready;
}

export function searchAmericaleeLines(q: string, slug = ""): AleLine[] {
  const needle = norm(q).replace(/\s+/g, " ").trim();
  if (needle.length < 2) return [];
  const hits: AleLine[] = [];
  for (const magazine of library()) {
    if (slug && magazine.slug !== slug) continue;
    for (let index = 0; index < magazine.lines.length; index += 1) {
      if (!magazine.folded[index].includes(needle)) continue;
      hits.push({ slug: magazine.slug, magazine: magazine.magazine, line: magazine.lines[index] });
      if (hits.length >= CAP) return hits;
    }
  }
  return hits;
}
