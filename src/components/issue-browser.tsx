import { Cover } from "@/components/cover";
import { NoteExcerpt, Reader } from "@/components/reader";
import { formatCount, publicationForIssue, publicationType } from "@/data/publications";
import { formatIssueDate, pageLabel, type Issue, type IssueResult } from "@/lib/archive";
import { useRouterState } from "@tanstack/react-router";
import type { MouseEvent } from "react";

export function IssueBrowser({
  result,
  page,
  onPage,
  activeId,
  onOpen,
  onClose,
  fallbackSlug,
  fallbackName,
  showPub,
  showType,
  kind = "issues",
  emptyHint,
  onlyListed = false,
  term = "",
  linkTo,
  also,
}: {
  result: IssueResult;
  page: number;
  onPage: (page: number) => void;
  activeId: string;
  onOpen: (id: string) => void;
  onClose: () => void;
  fallbackSlug: string;
  fallbackName: string;
  showPub?: boolean;
  showType?: boolean;
  kind?: "issues" | "notes";
  emptyHint?: string;
  onlyListed?: boolean;
  term?: string;
  linkTo?: (issue: Issue) => string | null;
  also?: Issue[];
}) {
  const hrefFor = useItemHref();
  const extra = also ?? [];
  if (!result) {
    return (
      <div className="mt-6 border border-rule bg-sheet px-4 py-8">
        <p className="nameplate text-3xl">Archive no contestó</p>
        <p className="mt-2 text-sm text-muted">El archivo no contestó. Probá de nuevo en un momento.</p>
      </div>
    );
  }
  if (!result.ok && extra.length === 0) {
    return (
      <div className="mt-6 border border-rule bg-sheet px-4 py-8">
        <p className="nameplate text-3xl">Archive no contestó</p>
        <p className="mt-2 text-sm text-muted">{result.message}</p>
      </div>
    );
  }

  const listed = result.ok ? result.items.find((item) => item.id === activeId) : undefined;
  const active = listed ?? (!onlyListed && activeId ? { id: activeId, title: activeId, collections: [] as string[] } : undefined);
  const activePub = active ? publicationForIssue(active.title, active.collections) : undefined;

  return (
    <div className="mt-6">
      {result.ok ? (
        <p className="text-sm text-muted">
          {formatCount(result.total)}{" "}
          {kind === "notes"
            ? result.total === 1
              ? "coincidencia"
              : "coincidencias"
            : result.total === 1
              ? "ejemplar"
              : "ejemplares"}
          {result.pages > 1 ? ` · página ${page} de ${formatCount(result.pages)}` : ""}
        </p>
      ) : (
        <div className="border border-rule bg-sheet px-4 py-8">
          <p className="nameplate text-3xl">Archive no contestó</p>
          <p className="mt-2 text-sm text-muted">{result.message}</p>
        </div>
      )}
      {result.ok && result.notice ? (
        <p className="mt-2 max-w-xl text-sm text-muted">
          <NoticeText text={result.notice} />
        </p>
      ) : null}

      {!result.ok ? (
        extra.length ? (
          <ul className="mt-4 flex flex-col gap-3">
            {extra.map((issue) => (
              <li key={issue.id}>
                <NoteRow issue={issue} showPub={showPub} showType={showType} href={issue.href || hrefFor(issue.id)} onOpen={onOpen} />
              </li>
            ))}
          </ul>
        ) : null
      ) : result.items.length === 0 ? (
        <div className="mt-4 border border-rule bg-sheet px-4 py-8">
          <p className="nameplate text-3xl">
            {result.notice?.includes("no contestó")
              ? "El archivo no contestó"
              : result.total > 0
                ? "Buscando esta página"
                : emptyHint?.includes("siguen")
                  ? "Buscando en los diarios"
                  : "Nada con esa búsqueda"}
          </p>
          <p className="mt-2 text-sm text-muted">
            {emptyHint
              ? emptyHint
              : kind === "notes"
                ? "Probá otra palabra o una frase entre comillas. Si el OCR no leyó esa nota, no va a aparecer."
                : "Probá otro año. Si escribiste una palabra, el archivo solo mira el título del ejemplar, no la nota."}
          </p>
        </div>
      ) : kind === "notes" ? (
        <ul className="mt-4 flex flex-col gap-3">
          {result.items.map((issue) => (
            <li key={issue.id}>
              <NoteRow issue={issue} showPub={showPub} showType={showType} href={linkTo?.(issue) || hrefFor(issue.id)} onOpen={onOpen} />
            </li>
          ))}
        </ul>
      ) : (
        <ul className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
          {result.items.map((issue) => (
            <li key={issue.id}>
              <IssueTile issue={issue} showPub={showPub} showType={showType} href={linkTo?.(issue) || hrefFor(issue.id)} onOpen={onOpen} />
            </li>
          ))}
        </ul>
      )}

      {result.ok && result.pages > 1 ? (
        <div className="mt-6 flex items-center gap-3">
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
            disabled={page >= result.pages}
            onClick={() => onPage(page + 1)}
            className="min-h-11 border border-ink px-4 text-sm transition-transform duration-150 ease-out enabled:active:scale-[0.96] disabled:opacity-40"
          >
            Siguiente
          </button>
        </div>
      ) : null}

      {active ? (
        <Reader
          issue={active}
          savedMeta={{
            slug: active.pubSlug || activePub?.slug || fallbackSlug,
            pubName: active.pubName || activePub?.name || fallbackName,
            image: active.image,
            href: active.href || active.pdf,
            title: active.title,
          }}
          onClose={onClose}
          term={term}
        />
      ) : null}
    </div>
  );
}

function useItemHref() {
  const pathname = useRouterState({ select: (state) => state.location.pathname });
  const searchStr = useRouterState({ select: (state) => state.location.searchStr });
  return (id: string) => {
    const params = new URLSearchParams(searchStr.startsWith("?") ? searchStr.slice(1) : searchStr);
    params.set("item", id);
    params.delete("hoja");
    const query = params.toString();
    return query ? `${pathname}?${query}` : pathname;
  };
}

function openHere(event: MouseEvent<HTMLAnchorElement>, id: string, onOpen: (id: string) => void) {
  if (event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
  event.preventDefault();
  onOpen(id);
}

function rowLabel(issue: Issue): string {
  if (issue.id.startsWith("iai:")) return issue.title;
  return formatIssueDate(issue.date, issue.title, issue.id);
}

export function NoteRow({
  issue,
  showPub,
  showType,
  href,
  onOpen,
}: {
  issue: Issue;
  showPub?: boolean;
  showType?: boolean;
  href: string;
  onOpen: (id: string) => void;
}) {
  const label = rowLabel(issue);
  const pub = showPub ? publicationForIssue(issue.title, issue.collections) : undefined;
  const name = showPub ? issue.pubName || pub?.name : undefined;
  const kind = showType ? publicationType(issue) : "";
  const leaf = pageLabel(issue.page);
  const external = /^https?:\/\//i.test(href);
  return (
    <a
      href={href}
      target={external ? "_blank" : undefined}
      rel={external ? "noreferrer" : undefined}
      onClick={external ? undefined : (event) => openHere(event, issue.id, onOpen)}
      className="flex w-full gap-3 border border-ink/15 bg-sheet p-2 text-left transition-transform duration-200 ease-out hover:-translate-y-0.5 active:scale-[0.96]"
    >
      <div className="w-16 shrink-0 overflow-hidden border border-rule bg-paper sm:w-20">
        <Cover
          id={issue.image ? "" : issue.id}
          src={issue.image}
          alt=""
          initial={label}
          whenVisible={external}
          className="aspect-3/4 w-full object-cover object-top"
        />
      </div>
      <span className="min-w-0 flex-1 py-1 pr-1">
        <span className="nameplate block text-2xl leading-none">{label}</span>
        <span className="mt-1 block text-xs text-muted">
          {kind ? <span>{kind}</span> : null}
          {kind && name ? " · " : ""}
          {name ? <span className="text-stamp">{name}</span> : null}
          {issue.title.toLocaleLowerCase("es") !== label.toLocaleLowerCase("es") ? (
            <>
              {kind || name ? " · " : ""}
              {issue.title}
            </>
          ) : null}
          {leaf ? `${kind || name || issue.title.toLocaleLowerCase("es") !== label.toLocaleLowerCase("es") ? " · " : ""}${leaf}` : ""}
        </span>
        {issue.excerpt ? (
          <span className="mt-2 line-clamp-4 block text-sm leading-snug">
            <NoteExcerpt text={issue.excerpt} />
          </span>
        ) : (
          <span className="mt-2 line-clamp-2 block text-xs text-muted">{issue.title}</span>
        )}
      </span>
    </a>
  );
}

function IssueTile({
  issue,
  showPub,
  showType,
  href,
  onOpen,
}: {
  issue: Issue;
  showPub?: boolean;
  showType?: boolean;
  href: string;
  onOpen: (id: string) => void;
}) {
  const label = rowLabel(issue);
  const pub = showPub ? publicationForIssue(issue.title, issue.collections) : undefined;
  const name = showPub ? issue.pubName || pub?.name : undefined;
  const kind = showType ? publicationType(issue) : "";
  const external = /^https?:\/\//i.test(href);
  return (
    <a
      href={href}
      target={external ? "_blank" : undefined}
      rel={external ? "noreferrer" : undefined}
      onClick={external ? undefined : (event) => openHere(event, issue.id, onOpen)}
      className="flex h-full w-full flex-col border border-ink/15 bg-sheet p-2 text-left transition-transform duration-200 ease-out hover:-translate-y-0.5 active:scale-[0.96]"
    >
      <div className="aspect-3/4 overflow-hidden border border-rule bg-paper">
        <Cover
          id={issue.image ? "" : issue.id}
          src={issue.image}
          alt=""
          initial={label}
          className="h-full w-full object-cover object-top"
        />
      </div>
      <span className="nameplate mt-2 text-lg leading-tight">{label}</span>
      {kind ? <span className="mt-1 text-xs text-muted">{kind}</span> : null}
      {name ? <span className="mt-1 text-xs text-stamp">{name}</span> : null}
      {!name && issue.title.toLocaleLowerCase("es") !== label.toLocaleLowerCase("es") ? (
        <span className="mt-1 line-clamp-2 text-xs text-muted">{issue.title}</span>
      ) : null}
    </a>
  );
}

function NoticeText({ text }: { text: string }) {
  const parts = text.split(/(https?:\/\/[^\s]+)/g);
  return (
    <>
      {parts.map((part, index) =>
        /^https?:\/\//.test(part) ? (
          <a key={index} href={part} target="_blank" rel="noopener noreferrer" className="underline">
            {part}
          </a>
        ) : (
          <span key={index}>{part}</span>
        ),
      )}
    </>
  );
}
