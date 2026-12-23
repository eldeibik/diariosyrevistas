import { useEffect, useRef, useState } from "react";
import { Cover } from "@/components/cover";
import { searchIaiDirect } from "@/lib/iai-query";
import { buscarIAI } from "@/lib/iai.functions";
import type { IaiHit, IaiSearchResult } from "@/lib/iai-search";

type IaiState = {
  q: string;
  pi: string;
  status: "loading" | "ready";
  result?: IaiSearchResult;
};

const DAY = 24 * 60 * 60 * 1000;

function cacheKey(q: string, pi: string): string {
  return `dyr-iai2|${q.trim().toLowerCase()}|${pi}`;
}

function readCache(q: string, pi: string): IaiHit[] | null {
  try {
    const raw = localStorage.getItem(cacheKey(q, pi));
    if (!raw) return null;
    const saved = JSON.parse(raw) as { at?: number; items?: IaiHit[] };
    if (!saved.at || Date.now() - saved.at > DAY || !Array.isArray(saved.items)) return null;
    return saved.items;
  } catch {
    return null;
  }
}

function writeCache(q: string, pi: string, items: IaiHit[]) {
  try {
    localStorage.setItem(cacheKey(q, pi), JSON.stringify({ at: Date.now(), items }));
  } catch {
    // The search still shows. The browser just refused to store it.
  }
}

async function firstHit(tasks: Promise<IaiSearchResult>[]): Promise<IaiSearchResult> {
  return new Promise((resolve, reject) => {
    let left = tasks.length;
    if (!left) {
      reject(new Error("IAI"));
      return;
    }
    for (const task of tasks) {
      task.then(
        (result) => {
          if (result?.ok) {
            resolve(result);
            return;
          }
          left -= 1;
          if (left === 0) resolve({ ok: false });
        },
        () => {
          left -= 1;
          if (left === 0) reject(new Error("IAI"));
        },
      );
    }
  });
}

export async function raceIaiSearch(q: string, pi: string, signal: AbortSignal): Promise<IaiHit[]> {
  const browser = searchIaiDirect(q, pi, signal).then((items): IaiSearchResult => ({ ok: true, items }));
  const server = buscarIAI({ data: { q, pi } }).catch((): IaiSearchResult => ({ ok: false }));
  const result = await firstHit([browser, server]);
  if (!result.ok) throw new Error("IAI");
  return result.items;
}

export function IaiHits({
  q,
  pi = "",
  heading = "Ibero-Amerikanisches Institut",
  onItems,
}: {
  q: string;
  pi?: string;
  heading?: string;
  onItems?: (items: IaiHit[]) => void;
}) {
  const query = q.trim();
  const [state, setState] = useState<IaiState | null>(null);
  const active = state && state.q === query && state.pi === pi ? state : null;
  const onItemsRef = useRef(onItems);
  onItemsRef.current = onItems;
  const report = (items: IaiHit[]) => onItemsRef.current?.(items);

  useEffect(() => {
    if (query.length < 2) return;
    let live = true;
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 6000);
    const cached = readCache(query, pi);
    if (cached) {
      setState({ q: query, pi, status: "ready", result: { ok: true, items: cached } });
      report(cached);
      return () => {
        live = false;
        clearTimeout(timer);
        controller.abort();
      };
    }
    setState({ q: query, pi, status: "loading" });
    raceIaiSearch(query, pi, controller.signal)
      .then((items) => {
        if (!live) return;
        writeCache(query, pi, items);
        report(items);
        setState({ q: query, pi, status: "ready", result: { ok: true, items } });
      })
      .catch(() => {
        if (!live) return;
        report([]);
        setState({ q: query, pi, status: "ready", result: { ok: false } });
      })
      .finally(() => clearTimeout(timer));
    return () => {
      live = false;
      clearTimeout(timer);
      controller.abort();
    };
  }, [query, pi]);

  if (query.length < 2) return null;
  if (!active || active.status !== "ready" || !active.result) {
    return (
      <section className="mt-6">
        <h2 className="nameplate text-xl">{heading}</h2>
        <p className="mt-2 text-sm text-muted">Buscando en el IAI…</p>
      </section>
    );
  }
  if (!active.result.ok) {
    return (
      <section className="mt-6">
        <h2 className="nameplate text-xl">{heading}</h2>
        <p className="mt-2 text-sm text-muted">IAI no respondió</p>
      </section>
    );
  }
  if (!active.result.items.length) {
    return (
      <section className="mt-6">
        <h2 className="nameplate text-xl">{heading}</h2>
        <p className="mt-2 text-sm text-muted">Nada en el IAI con esa palabra.</p>
      </section>
    );
  }
  return (
    <section className="mt-6">
      <h2 className="nameplate text-xl">{heading}</h2>
      <ul className="mt-3 grid gap-3 sm:grid-cols-2">
        {active.result.items.map((item) => (
          <li key={item.link}>
            <a
              href={item.link}
              target="_blank"
              rel="noreferrer"
              className="flex min-w-0 gap-3 border border-ink/15 bg-sheet p-2 transition-transform duration-200 ease-out hover:-translate-y-0.5 active:scale-[0.96]"
            >
              <div className="h-24 w-16 shrink-0 overflow-hidden border border-rule bg-paper">
                <Cover
                  id=""
                  src={item.image}
                  alt=""
                  initial={item.magazine}
                  whenVisible
                  className="h-full w-full object-cover object-top"
                />
              </div>
              <span className="min-w-0">
                <span className="block text-xs tracking-widest text-stamp uppercase">{item.magazine}</span>
                {item.issue || item.page ? (
                  <span className="mt-1 block text-xs text-muted">
                    {[item.issue, item.page ? `pág. ${item.page}` : ""].filter(Boolean).join(", ")}
                  </span>
                ) : null}
                {item.article ? <span className="nameplate mt-1 block text-lg leading-tight">{item.article}</span> : null}
                {item.author ? <span className="mt-1 block text-xs text-muted">{item.author}</span> : null}
              </span>
            </a>
          </li>
        ))}
      </ul>
    </section>
  );
}
