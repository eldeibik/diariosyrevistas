import type { SourceOk } from "@/lib/source-search";

const DAY = 24 * 60 * 60 * 1000;

function keyOf(name: string, query: string): string {
  return `dyr-src3|${name}|${query}`;
}

export function readSourceCache(name: string, query: string, allowExpired = false): SourceOk | null {
  if (typeof localStorage === "undefined") return null;
  try {
    const raw = localStorage.getItem(keyOf(name, query));
    if (!raw) return null;
    const saved = JSON.parse(raw) as { at?: number; data?: SourceOk };
    if (!saved.at || !saved.data || saved.data.ok !== true) return null;
    if (!allowExpired && Date.now() - saved.at > DAY) return null;
    return { ...saved.data, stale: undefined };
  } catch {
    return null;
  }
}

export function writeSourceCache(name: string, query: string, data: SourceOk) {
  if (typeof localStorage === "undefined") return;
  try {
    const clean = { ...data, stale: undefined };
    localStorage.setItem(keyOf(name, query), JSON.stringify({ at: data.at || Date.now(), data: clean }));
  } catch {
    // The list still shows. The browser just refused to store it.
  }
}

export function savedNote(at: number): string {
  const fecha = new Intl.DateTimeFormat("es-AR", {
    day: "numeric",
    month: "short",
    year: "numeric",
  }).format(new Date(at));
  return `Resultados guardados del ${fecha}; Archive.org no responde ahora`;
}
