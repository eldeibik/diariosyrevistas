import { createHash } from "node:crypto";
import { mkdir, readdir, readFile, rename, stat, unlink, writeFile } from "node:fs/promises";
import { join } from "node:path";

/**
 * Small persistent JSON cache for successful Archive.org search responses.
 *
 * - Directory: CACHE_DIR, else /var/cache/diariosyrevistas, else /tmp/diariosyrevistas-cache.
 * - Only successful values are written (callers never pass failures).
 * - At most MAX_ENTRIES files; the oldest are pruned.
 * - Any filesystem error disables nothing permanently but is swallowed: the
 *   in-memory caches keep working.
 */

const MAX_ENTRIES = 500;
const DEFAULT_DIRS = ["/var/cache/diariosyrevistas", "/tmp/diariosyrevistas-cache"];

let dirPromise: Promise<string | null> | null = null;
let writes = 0;

async function usable(dir: string): Promise<boolean> {
  try {
    await mkdir(dir, { recursive: true });
    const probe = join(dir, `.probe-${process.pid}`);
    await writeFile(probe, "ok");
    await unlink(probe);
    return true;
  } catch {
    return false;
  }
}

async function resolveDir(): Promise<string | null> {
  const candidates = process.env.CACHE_DIR ? [process.env.CACHE_DIR, ...DEFAULT_DIRS] : DEFAULT_DIRS;
  for (const dir of candidates) {
    if (await usable(dir)) return dir;
  }
  return null;
}

function cacheDir(): Promise<string | null> {
  dirPromise ??= resolveDir();
  return dirPromise;
}

function fileFor(dir: string, ns: string, key: string): string {
  const hash = createHash("sha1").update(key).digest("hex");
  return join(dir, `${ns}-${hash}.json`);
}

export async function diskGet<T>(ns: string, key: string, ttlMs: number): Promise<T | null> {
  const dir = await cacheDir();
  if (!dir) return null;
  const file = fileFor(dir, ns, key);
  try {
    const raw = await readFile(file, "utf8");
    const parsed = JSON.parse(raw) as { at?: number; key?: string; value?: T };
    if (parsed.key !== key || typeof parsed.at !== "number") return null;
    if (Date.now() - parsed.at > ttlMs) {
      void unlink(file).catch(() => {});
      return null;
    }
    return parsed.value ?? null;
  } catch {
    return null;
  }
}

async function prune(dir: string): Promise<void> {
  try {
    const names = (await readdir(dir)).filter((n) => n.endsWith(".json"));
    if (names.length <= MAX_ENTRIES) return;
    const stats = await Promise.all(
      names.map(async (n) => {
        try {
          return { n, t: (await stat(join(dir, n))).mtimeMs };
        } catch {
          return { n, t: 0 };
        }
      }),
    );
    stats.sort((a, b) => a.t - b.t);
    for (const { n } of stats.slice(0, stats.length - MAX_ENTRIES + 25)) {
      await unlink(join(dir, n)).catch(() => {});
    }
  } catch {
    /* ignore */
  }
}

export async function diskSet(ns: string, key: string, value: unknown): Promise<void> {
  if (value == null) return;
  const dir = await cacheDir();
  if (!dir) return;
  const file = fileFor(dir, ns, key);
  const tmp = `${file}.${process.pid}.${Math.random().toString(36).slice(2)}.tmp`;
  try {
    await writeFile(tmp, JSON.stringify({ at: Date.now(), key, value }));
    await rename(tmp, file);
    writes += 1;
    if (writes % 20 === 1) void prune(dir);
  } catch {
    void unlink(tmp).catch(() => {});
  }
}

export async function diskCacheDir(): Promise<string | null> {
  return cacheDir();
}
