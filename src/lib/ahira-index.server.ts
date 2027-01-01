import { existsSync, readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { spawn } from "node:child_process";

type Index = { root: string; slugs: Set<string>; mapping: [string, number][] };
let cached: Index | null | undefined;

function load(): Index | null {
  if (cached !== undefined) return cached;
  const candidates = [join(process.cwd(), ".output/server/ahira-index")];
  try {
    let dir = dirname(fileURLToPath(import.meta.url));
    for (let i = 0; i < 3; i++) {
      candidates.unshift(join(dir, "ahira-index"));
      dir = dirname(dir);
    }
  } catch {
    // Use the working directory when the runtime does not expose a file URL.
  }
  for (const root of candidates) {
    try {
      const manifest = JSON.parse(readFileSync(join(root, "manifest.json"), "utf8")) as { slugs: string[]; mapping: [string, number][] };
      if (existsSync(join(root, "normalized/all.txt"))) {
        cached = { root, slugs: new Set(manifest.slugs), mapping: manifest.mapping };
        return cached;
      }
    } catch {
      // Other build targets retain the bundled texts.
    }
  }
  cached = null;
  return null;
}

export function hasAhiraIndex(slug: string): boolean {
  return load()?.slugs.has(slug) ?? false;
}

export function readIndexedAhira(slug: string, index: number): string {
  const idx = load();
  if (!idx) return "";
  try {
    return readFileSync(join(idx.root, "original", slug, `${index}.txt`), "utf8");
  } catch {
    return "";
  }
}

function fold(value: string): string {
  return value.normalize("NFD").replace(/\p{M}/gu, "").toLowerCase().replace(/\s+/g, " ");
}

function searchTerm(root: string, term: string): Promise<Set<string> | null> {
  return new Promise((resolve) => {
    // Only return the publication and issue identifiers, not the full matching text.
    const script = 'LC_ALL=C grep -a -n -F -e "$1" -- "$2" | cut -d: -f1; exit "${PIPESTATUS[0]}"';
    const child = spawn("/bin/bash", ["-c", script, "ahira-search", term, join(root, "normalized/all.txt")]);
    const found = new Set<string>();
    let pending = "";
    let failed = false;
    const timer = setTimeout(() => { failed = true; child.kill(); }, 10000);
    child.stdout.setEncoding("utf8");
    child.stdout.on("data", (chunk: string) => {
      pending += chunk;
      let at: number;
      while ((at = pending.indexOf("\n")) >= 0) {
        found.add(pending.slice(0, at));
        pending = pending.slice(at + 1);
      }
    });
    child.stderr.resume();
    child.on("error", () => { clearTimeout(timer); resolve(null); });
    child.on("close", (code) => {
      clearTimeout(timer);
      if (pending) found.add(pending);
      resolve(!failed && (code === 0 || code === 1) ? found : null);
    });
  });
}

export async function indexedAhiraMatches(terms: string[], only = ""): Promise<Map<string, Set<number>> | null> {
  const idx = load();
  if (!idx) return null;
  let result: Set<string> | null = null;
  for (const term of terms) {
    const found = await searchTerm(idx.root, fold(term));
    if (!found) return null;
    if (result) {
      const previous: Set<string> = result;
      result = new Set([...found].filter((key) => previous.has(key)));
    } else result = found;
  }
  const bySlug = new Map<string, Set<number>>();
  for (const slug of idx.slugs) bySlug.set(slug, new Set());
  for (const key of result ?? []) {
    const entry = idx.mapping[Number(key) - 1];
    if (!entry) continue;
    const [slug, index] = entry;
    if (!only || slug === only) bySlug.get(slug)?.add(Number(index));
  }
  return bySlug;
}
