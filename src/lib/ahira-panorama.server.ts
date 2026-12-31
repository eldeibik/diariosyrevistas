import { existsSync, readFileSync, readdirSync, statSync } from "node:fs";
import { join } from "node:path";
import { execFile } from "node:child_process";

/**
 * Panorama tiene 362 números guardados en el servidor, fuera de .output.
 * Los archivos normalizados permiten buscar con grep sin cargar toda la
 * revista en la memoria del servidor.
 */
export function panoramaDir(): string {
  const root = process.env.AHIRA_TEXT_DIR || join(process.cwd(), "src/data/ahira-text");
  return join(root, "panorama");
}

export function panoramaNormalizedDir(): string {
  const root = process.env.AHIRA_TEXT_DIR || join(process.cwd(), "src/data/ahira-text");
  return join(root, "..", "ahira-panorama-normalized");
}

export function panoramaVersion(): string {
  if (typeof process === "undefined" || !process.cwd) return "";
  try {
    const st = statSync(panoramaDir());
    return String(st.mtimeMs) + ":" + String(st.ctimeMs);
  } catch {
    return "";
  }
}

export function normalizePanorama(value: string): string {
  return value.normalize("NFD").replace(/\p{M}/gu, "").toLowerCase().replace(/\s+/g, " ");
}

export function readPanorama(index: number): string {
  try {
    return readFileSync(join(panoramaDir(), String(index) + ".txt"), "utf8");
  } catch {
    return "";
  }
}

function grepTerm(term: string): Promise<Set<number> | null> {
  return new Promise((resolve) => {
    const dir = panoramaNormalizedDir();
    execFile(
      "grep",
      ["-a", "-l", "-F", "--include=*.txt", "-r", "-e", term, "--", dir],
      { env: { ...process.env, LC_ALL: "C" }, maxBuffer: 2 * 1024 * 1024, timeout: 5000 },
      (error, stdout) => {
        if (error && (error as NodeJS.ErrnoException & { code?: unknown }).code !== 1) {
          resolve(null);
          return;
        }
        const found = new Set<number>();
        for (const line of String(stdout || "").split("\n")) {
          const m = /(\d+)\.txt$/.exec(line);
          if (m) found.add(Number(m[1]));
        }
        resolve(found);
      },
    );
  });
}

/** Para cada término, índices de números cuyo texto completo lo contiene. */
export async function panoramaMatches(terms: string[]): Promise<Set<number>[]> {
  const normalized = terms.map((term) => normalizePanorama(term));
  const results: Array<Set<number> | null> = [];
  if (existsSync(panoramaNormalizedDir())) {
    for (const term of normalized) results.push(await grepTerm(term));
  } else {
    for (const _ of normalized) results.push(null);
  }
  const dir = panoramaDir();
  if (!existsSync(dir)) return normalized.map(() => new Set<number>());
  const sets = results.map((result) => result ?? new Set<number>());
  let count = 0;
  for (const name of readdirSync(dir)) {
    const m = /^(\d+)\.txt$/.exec(name);
    if (!m) continue;
    const index = Number(m[1]);
    const hasIndex = existsSync(join(panoramaNormalizedDir(), name));
    if (hasIndex && results.every((r) => r !== null)) continue;
    const text = normalizePanorama(readPanorama(index));
    normalized.forEach((term, k) => {
      if (text.includes(term)) sets[k].add(index);
    });
    if (++count % 10 === 0) await new Promise((resolve) => setTimeout(resolve, 0));
  }
  return sets;
}
