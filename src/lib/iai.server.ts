import { getIaiByPi } from "@/data/iai";
import type { IaiHit, IaiSearchResult } from "@/lib/iai-search";
import { phraseOf, searchIaiDirect } from "@/lib/iai-query";

const TTL = 24 * 60 * 60 * 1000;
const cache = new Map<string, { at: number; items: IaiHit[] }>();
const inflight = new Map<string, Promise<IaiHit[]>>();

export async function searchIaiRecords(input: { q: string; pi: string }): Promise<IaiSearchResult> {
  const q = phraseOf(input.q);
  if (q.length < 2) return { ok: true, items: [] };
  const pi = input.pi.trim();
  if (pi && !getIaiByPi(pi)) return { ok: true, items: [] };
  const key = `${q.toLowerCase()}|${pi}`;
  const saved = cache.get(key);
  if (saved && Date.now() - saved.at < TTL) return { ok: true, items: saved.items };
  const running = inflight.get(key);
  if (running) {
    try {
      return { ok: true, items: await running };
    } catch {
      return { ok: false };
    }
  }

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 6000);
  const job = searchIaiDirect(q, pi, controller.signal)
    .then((items) => {
      if (items.every((item) => item.magazine && item.magazine !== "IAI")) {
        cache.set(key, { at: Date.now(), items });
      }
      return items;
    })
    .finally(() => {
      clearTimeout(timer);
      inflight.delete(key);
    });
  inflight.set(key, job);
  try {
    return { ok: true, items: await job };
  } catch {
    return { ok: false };
  }
}
