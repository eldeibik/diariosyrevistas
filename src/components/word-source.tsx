import { useCallback, useEffect, useRef, useState } from "react";
import { NoteRow } from "@/components/issue-browser";
import { readSourceCache, writeSourceCache } from "@/lib/source-cache";
import { formatCount } from "@/data/publications";
import type { Issue } from "@/lib/archive";
import type { SourceOk, SourceResult } from "@/lib/source-search";

export function useWordSource(
  name: string,
  query: string,
  enabled: boolean,
  run: (fresh: boolean) => Promise<SourceResult>,
) {
  const runRef = useRef(run);
  runRef.current = run;
  const [phase, setPhase] = useState<"loading" | "empty" | "fail" | "ready">("loading");
  const [result, setResult] = useState<SourceOk | null>(null);

  const reload = useCallback(
    (fresh: boolean) => {
      if (!enabled) {
        setPhase("empty");
        setResult(null);
        return () => {};
      }
      let live = true;
      const show = (value: SourceOk | null, failed: boolean) => {
        if (!live) return;
        if (value) {
          setResult(failed ? { ...value, stale: true } : { ...value, stale: undefined });
          setPhase(value.items.length || value.total > 0 ? "ready" : "empty");
          return;
        }
        setResult(null);
        setPhase(failed ? "fail" : "empty");
      };
      if (!fresh) {
        const cached = readSourceCache(name, query);
        if (cached) show(cached, false);
        else {
          setPhase("loading");
          setResult(null);
        }
      }
      runRef
        .current(fresh)
        .then((value) => {
          if (!live) return;
          if (!value?.ok) {
            const fallback = readSourceCache(name, query, true);
            if (fallback) show(fallback, true);
            else show(null, true);
            return;
          }
          if (!value.stale) {
            writeSourceCache(name, query, value);
            show(value, false);
            return;
          }
          if (value.ok && value.stale) {
            show(value, true);
            return;
          }
          const fallback = readSourceCache(name, query, true);
          if (fallback) show(fallback, true);
          else show(null, true);
        })
        .catch(() => {
          const fallback = readSourceCache(name, query, true);
          if (fallback) show(fallback, true);
          else show(null, true);
        });
      return () => {
        live = false;
      };
    },
    [name, query, enabled],
  );

  useEffect(() => reload(false), [reload]);
  return { phase, result, retry: () => reload(true) };
}

export function WordSource({
  label,
  phase,
  total,
  items,
  staleAt,
  note,
  page,
  pages,
  onPage,
  onRetry,
  showPub,
  showType,
  linkFor,
  onOpen,
}: {
  label: string;
  phase: "loading" | "empty" | "fail" | "ready";
  total: number;
  items: Issue[];
  staleAt?: number;
  note?: string;
  page?: number;
  pages?: number;
  onPage?: (page: number) => void;
  onRetry: () => void;
  showPub?: boolean;
  showType?: boolean;
  linkFor: (issue: Issue) => string;
  onOpen: (id: string) => void;
}) {
  const state =
    phase === "loading"
      ? "Buscando…"
      : phase === "fail"
        ? "No respondió"
        : phase === "empty"
          ? "No encontré esa palabra"
          : total === 1
            ? "1 coincidencia"
            : `${formatCount(total)} coincidencias`;
  return (
    <section className="mt-6">
      <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
        <p className="text-xs tracking-widest text-muted uppercase">
          {label}
          <span className="ml-2 tracking-normal normal-case">
            {state}
            {pages && pages > 1 && page ? ` · página ${page} de ${formatCount(pages)}` : ""}
          </span>
        </p>
        {phase === "fail" || staleAt ? (
          <button
            type="button"
            onClick={onRetry}
            className="min-h-11 border border-ink px-3 text-sm text-ink"
          >
            Reintentar
          </button>
        ) : null}
      </div>
      {note ? <p className="mt-2 max-w-xl text-sm text-muted">{note}</p> : null}
      {items.length ? (
        <ul className="mt-3 flex flex-col gap-3">
          {items.map((issue) => (
            <li key={`${issue.id}:${issue.page ?? ""}`}>
              <NoteRow issue={issue} showPub={showPub} showType={showType} href={linkFor(issue)} onOpen={onOpen} />
            </li>
          ))}
        </ul>
      ) : null}
      {pages && pages > 1 && page && onPage ? (
        <div className="mt-4 flex items-center gap-3">
          <button
            type="button"
            disabled={page <= 1}
            onClick={() => onPage(page - 1)}
            className="min-h-11 border border-ink px-4 text-sm transition-transform duration-150 ease-out enabled:active:scale-[0.96] disabled:opacity-40"
          >
            Anterior
          </button>
          <button
            type="button"
            disabled={page >= pages}
            onClick={() => onPage(page + 1)}
            className="min-h-11 border border-ink px-4 text-sm transition-transform duration-150 ease-out enabled:active:scale-[0.96] disabled:opacity-40"
          >
            Siguiente
          </button>
        </div>
      ) : null}
    </section>
  );
}
