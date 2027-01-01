import { useEffect, useRef, useState, type ReactNode } from "react";
import { Bookmark, ChevronLeft, ChevronRight, ExternalLink, X } from "lucide-react";
import { detailsUrl, embedUrl, formatIssueDate, pageLabel, searchFragment, type Issue } from "@/lib/archive";
import { locateWord, type WordSpot } from "@/lib/highlight.functions";
import { isSaved, toggleSaved, type SavedIssue } from "@/lib/saved";
import { buildShareUrl, readSharedPage, ShareButton } from "@/components/share-button";

export function NoteExcerpt({ text, className }: { text: string; className?: string }) {
  const nodes: ReactNode[] = [];
  const marks = /\{\{\{([\s\S]*?)\}\}\}/g;
  let last = 0;
  let match: RegExpExecArray | null;
  let key = 0;
  while ((match = marks.exec(text))) {
    if (match.index > last) nodes.push(text.slice(last, match.index));
    nodes.push(
      <mark key={key} className="bg-[#ffe14d] px-0.5 text-ink">
        {match[1]}
      </mark>,
    );
    key += 1;
    last = match.index + match[0].length;
  }
  if (last < text.length) nodes.push(text.slice(last));
  return <span className={className}>{nodes}</span>;
}

export function Reader({
  issue,
  savedMeta,
  term = "",
  onClose,
}: {
  issue: Issue;
  savedMeta: Omit<SavedIssue, "id" | "title"> & { title?: string };
  term?: string;
  onClose: () => void;
}) {
  const [saved, setSaved] = useState(false);
  const [current, setCurrent] = useState<{ key: string; shown: number; hit: number } | null>(null);
  const outside = issue.href || issue.pdf;
  const outsideHref = issue.href || issue.pdf || detailsUrl(issue.id);
  const outsideLabel = issue.href ? "Ahira" : issue.pdf ? "PDF" : "Archive.org";
  const label = formatIssueDate(issue.date, issue.title, issue.id);
  const leaf = pageLabel(issue.page);
  const readerKey = JSON.stringify([issue.id, term, issue.excerpt || "", issue.pdf || ""]);
  const visible = term.trim().length >= 2 && current?.key === readerKey ? current : null;

  const getShareData = () => {
    const parts: string[] = [];
    const add = (part?: string | null) => {
      const value = part?.trim();
      if (value && !parts.some((existing) => existing.toLocaleLowerCase("es") === value.toLocaleLowerCase("es"))) {
        parts.push(value);
      }
    };
    add(savedMeta.pubName);
    add(label);
    add(visible ? `página ${visible.shown + 1}` : leaf);
    return {
      title: `${parts.join(" · ")} · Diarios y revistas`,
      url: buildShareUrl(issue.id, visible),
    };
  };

  useEffect(() => {
    setSaved(isSaved(issue.id));
  }, [issue.id]);

  const closeRef = useRef(onClose);
  closeRef.current = onClose;

  useEffect(() => {
    const previous = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") closeRef.current();
    };
    window.addEventListener("keydown", onKey);
    return () => {
      document.body.style.overflow = previous;
      window.removeEventListener("keydown", onKey);
    };
  }, []);

  return (
    <div className="fixed inset-0 z-40 flex flex-col bg-ink/40" role="presentation" onClick={onClose}>
      <div
        role="dialog"
        aria-modal="true"
        aria-label={issue.title}
        className="mt-auto flex h-[100dvh] w-full min-w-0 flex-col overflow-hidden bg-sheet sm:mt-6 sm:h-[calc(100dvh-1.5rem)] sm:rounded-t-sm"
        onClick={(event) => event.stopPropagation()}
      >
        <div className="relative flex items-center gap-0.5 border-b border-rule px-2 py-2 sm:gap-2 sm:px-3">
          <div className="min-w-0 flex-1">
            <p className="nameplate truncate text-xl">{label}</p>
            <p className="truncate text-xs text-muted">
              {term.trim().length >= 2
                ? "Marcada en amarillo. Abajo están las otras páginas"
                : leaf
                  ? `${leaf} · ${issue.title}`
                  : issue.title}
            </p>
          </div>
          <button
            type="button"
            className="inline-flex min-h-11 shrink-0 items-center gap-1 px-1 text-sm transition-transform duration-150 ease-out active:scale-[0.96] sm:px-2"
            onClick={() => {
              const next = toggleSaved({
                id: issue.id,
                title: issue.title,
                slug: savedMeta.slug,
                pubName: savedMeta.pubName,
                image: savedMeta.image || issue.image,
                href: savedMeta.href || issue.href || issue.pdf,
              });
              setSaved(next.some((item) => item.id === issue.id));
            }}
          >
            <Bookmark className="size-4" fill={saved ? "currentColor" : "none"} />
            {saved ? "Guardado" : "Guardar"}
          </button>
          <ShareButton key={readerKey} getData={getShareData} />
          <a
            href={outsideHref}
            target="_blank"
            rel="noreferrer"
            aria-label={`Abrir en ${outsideLabel}`}
            title={`Abrir en ${outsideLabel}`}
            className="inline-flex h-11 w-9 shrink-0 items-center justify-center gap-1 px-0 text-sm sm:w-auto sm:px-2"
          >
            <ExternalLink className="size-4" />
            <span className="hidden sm:inline">{outsideLabel}</span>
          </a>
          <button
            type="button"
            onClick={onClose}
            className="inline-flex h-11 w-9 shrink-0 items-center justify-center transition-transform duration-150 ease-out active:scale-[0.96] sm:w-11"
            aria-label="Cerrar"
          >
            <X className="size-5" />
          </button>
        </div>
        {issue.excerpt ? (
          <p className="relative z-10 max-h-20 shrink-0 overflow-hidden border-b border-rule bg-sheet px-3 py-2 text-sm leading-snug">
            <NoteExcerpt text={issue.excerpt} />
          </p>
        ) : null}
        {term.trim().length >= 2 ? (
          <MarkedPage onPage={(shown, hit) => setCurrent(shown == null || hit == null ? null : { key: readerKey, shown, hit })} id={issue.id} term={term} excerpt={issue.excerpt || ""} page={issue.page} pdf={issue.pdf} />
        ) : issue.pdf ? (
          <iframe title={issue.title} src={pdfUrl(issue.pdf, term)} className="min-h-0 w-full flex-1 bg-paper" />
        ) : outside ? (
          <div className="flex-1 overflow-auto bg-paper px-4 py-6">
            {issue.image ? (
              <img src={issue.image} alt="" className="mx-auto max-h-80 border border-rule" />
            ) : null}
            {issue.excerpt ? (
              <p className="mx-auto mt-4 max-w-xl text-sm leading-relaxed whitespace-pre-wrap">
                <NoteExcerpt text={issue.excerpt} />
              </p>
            ) : (
              <p className="mx-auto mt-4 max-w-xl text-sm text-muted">
                Este ejemplar no tiene PDF en Ahira. El enlace abre la ficha.
              </p>
            )}
          </div>
        ) : term.trim().length >= 2 ? (
          <MarkedPage onPage={(shown, hit) => setCurrent(shown == null || hit == null ? null : { key: readerKey, shown, hit })} id={issue.id} term={term} excerpt={issue.excerpt || ""} page={issue.page} />
        ) : (
          <iframe
            title={issue.title}
            src={embedUrl(issue.id, issue.page)}
            className="min-h-0 w-full flex-1 bg-paper"
          />
        )}
      </div>
    </div>
  );
}

function pdfUrl(url: string, term: string): string {
  const fragment = searchFragment(term);
  if (!fragment || url.includes("#")) return url;
  return `${url}#search=${fragment}&phrase=true`;
}

function MarkedPage({
  id,
  term,
  excerpt,
  page,
  pdf,
  onPage,
}: {
  id: string;
  term: string;
  excerpt: string;
  page?: number;
  pdf?: string;
  onPage: (shown: number | null, hit: number | null) => void;
}) {
  const [spot, setSpot] = useState<WordSpot | null>(null);
  const [leaf, setLeaf] = useState<number | null>(null);
  const [failed, setFailed] = useState(false);
  const [width, setWidth] = useState<number | undefined>(undefined);
  const scroller = useRef<HTMLDivElement>(null);
  const frame = useRef<HTMLDivElement>(null);
  const first = useRef<HTMLElement>(null);
  const natural = useRef({ w: 0, h: 0 });
  const scaleRef = useRef(1);

  useEffect(() => {
    let cancel = false;
    setSpot(null);
    setLeaf(null);
    setFailed(false);
    setWidth(undefined);
    scaleRef.current = 1;
    natural.current = { w: 0, h: 0 };
    const timer = window.setTimeout(() => {
      cancel = true;
      setSpot({ ok: false });
    }, 25000);
    void locateWord({ data: { id, q: term, excerpt, pdf } })
      .then((value) => {
        if (cancel) return;
        window.clearTimeout(timer);
        setSpot(value && typeof value === "object" ? value : { ok: false });
        if (value?.ok) {
          const shared = readSharedPage();
          setLeaf(shared != null && shared < value.pages ? shared : value.page);
        }
      })
      .catch(() => {
        if (!cancel) {
          window.clearTimeout(timer);
          setSpot({ ok: false });
        }
      });
    return () => {
      cancel = true;
      window.clearTimeout(timer);
    };
  }, [id, term, excerpt, pdf]);

  const ready = Boolean(spot?.ok) && leaf != null;
  const shown = spot?.ok && leaf != null ? leaf : 0;
  const onHit = Boolean(spot?.ok && leaf === spot.page);
  const onPageRef = useRef(onPage);
  onPageRef.current = onPage;
  const hitPage = spot?.ok ? spot.page : null;
  useEffect(() => {
    if (hitPage != null && leaf != null && !(failed && leaf === hitPage)) onPageRef.current(leaf, hitPage);
    else onPageRef.current(null, null);
  }, [id, term, excerpt, pdf, hitPage, leaf, failed]);

  useEffect(() => {
    if (!spot?.ok || leaf == null) return;
    const onKey = (event: KeyboardEvent) => {
      if (event.key !== "ArrowLeft" && event.key !== "ArrowRight") return;
      event.preventDefault();
      setLeaf((current) => {
        const now = current ?? spot.page;
        const next = event.key === "ArrowLeft" ? now - 1 : now + 1;
        return next < 0 || next >= spot.pages ? now : next;
      });
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [spot, leaf]);

  useEffect(() => {
    setFailed(false);
    setWidth(undefined);
    scaleRef.current = 1;
    natural.current = { w: 0, h: 0 };
    scroller.current?.scrollTo(0, 0);
  }, [shown]);
  useEffect(() => {
    if (!ready) return;
    const box = scroller.current;
    const sheet = frame.current;
    if (!box || !sheet) return;

    let startDist = 0;
    let startScale = 1;
    let originX = 0;
    let originY = 0;
    let pinching = false;
    let blockPan = false;

    const limits = () => {
      const nw = natural.current.w;
      const nh = natural.current.h;
      if (!nw || !nh) return { min: 0.2, max: 1 };
      const fitW = box.clientWidth / nw;
      const fitH = box.clientHeight / nh;
      const fit = Math.min(fitW, fitH);
      return { min: Math.min(1, fit), max: 1 };
    };

    const apply = (next: number, ox: number, oy: number, vx: number, vy: number) => {
      const nw = natural.current.w;
      if (!nw) return;
      const { min, max } = limits();
      const scale = Math.min(max, Math.max(min, next));
      scaleRef.current = scale;
      sheet.style.width = `${nw * scale}px`;
      box.scrollLeft = ox * scale - vx;
      box.scrollTop = oy * scale - vy;
    };

    const onStart = (event: TouchEvent) => {
      if (event.touches.length !== 2) return;
      event.preventDefault();
      pinching = true;
      blockPan = false;
      const [a, b] = [event.touches[0], event.touches[1]];
      startDist = Math.hypot(a.clientX - b.clientX, a.clientY - b.clientY) || 1;
      startScale = scaleRef.current || 1;
      const rect = box.getBoundingClientRect();
      const viewX = (a.clientX + b.clientX) / 2 - rect.left;
      const viewY = (a.clientY + b.clientY) / 2 - rect.top;
      originX = (box.scrollLeft + viewX) / startScale;
      originY = (box.scrollTop + viewY) / startScale;
    };

    const onMove = (event: TouchEvent) => {
      if (blockPan && event.touches.length < 2) {
        event.preventDefault();
        return;
      }
      if (!pinching || event.touches.length < 2) return;
      event.preventDefault();
      const [a, b] = [event.touches[0], event.touches[1]];
      const dist = Math.hypot(a.clientX - b.clientX, a.clientY - b.clientY) || 1;
      const rect = box.getBoundingClientRect();
      const viewX = (a.clientX + b.clientX) / 2 - rect.left;
      const viewY = (a.clientY + b.clientY) / 2 - rect.top;
      apply(startScale * (dist / startDist), originX, originY, viewX, viewY);
    };

    const onEnd = (event: TouchEvent) => {
      if (event.touches.length >= 2) return;
      if (!pinching && !blockPan) return;
      pinching = false;
      blockPan = event.touches.length > 0;
      const nw = natural.current.w;
      if (nw) setWidth(nw * scaleRef.current);
    };

    box.addEventListener("touchstart", onStart, { passive: false });
    box.addEventListener("touchmove", onMove, { passive: false });
    box.addEventListener("touchend", onEnd);
    box.addEventListener("touchcancel", onEnd);
    return () => {
      box.removeEventListener("touchstart", onStart);
      box.removeEventListener("touchmove", onMove);
      box.removeEventListener("touchend", onEnd);
      box.removeEventListener("touchcancel", onEnd);
    };
  }, [ready]);

  const align = () => {
    const mark = first.current;
    const box = scroller.current;
    if (!mark || !box) return;
    const host = mark.offsetParent instanceof HTMLElement ? mark.offsetParent : mark;
    const top = host.offsetTop + mark.offsetTop - box.clientHeight * 0.32;
    const left = host.offsetLeft + mark.offsetLeft - Math.max(24, (box.clientWidth - mark.offsetWidth) / 2);
    box.scrollTo({ top: Math.max(0, top), left: Math.max(0, left) });
  };

  if (!spot) {
    return <p className="px-4 py-8 text-sm text-muted">Buscando la página…</p>;
  }
  if (!spot?.ok || (failed && onHit)) {
    if (pdf) return <iframe title={id} src={pdfUrl(pdf, term)} className="min-h-0 w-full flex-1 bg-paper" />;
    return <iframe title={id} src={embedUrl(id, page, term)} className="min-h-0 w-full flex-1 bg-paper" />;
  }
  const src = onHit ? spot.image : `${spot.prefix}${String(shown).padStart(4, "0")}${spot.suffix}`;
  const turn = (next: number) => {
    if (next < 0 || next >= spot.pages) return;
    setLeaf(next);
  };
  return (
    <div className="flex min-h-0 w-full min-w-0 flex-1 flex-col">
      <div
        ref={scroller}
        className="min-h-0 w-full min-w-0 flex-1 overflow-auto bg-paper"
        style={{ touchAction: "pan-x pan-y" }}
      >
        <div ref={frame} className="relative mx-auto w-max" style={width ? { width } : undefined}>
          {failed ? <p className="px-4 py-8 text-sm text-muted">Esa página no abre.</p> : null}
          <img
            key={shown}
            src={src}
            alt=""
            className={`block h-auto max-w-none ${failed ? "hidden" : ""} ${width ? "w-full" : ""}`}
            onLoad={(event) => {
              const img = event.currentTarget;
              natural.current = { w: img.naturalWidth, h: img.naturalHeight };
              scaleRef.current = 1;
              if (frame.current) frame.current.style.width = `${img.naturalWidth}px`;
              setWidth(img.naturalWidth);
              if (onHit) align();
            }}
            onError={() => setFailed(true)}
          />
          {onHit
            ? spot.boxes.map((box, index) => (
                <mark
                  key={`${box.x}-${box.y}-${index}`}
                  ref={index === 0 ? first : undefined}
                  className="pointer-events-none absolute bg-[#ffe14d] mix-blend-multiply"
                  style={{
                    left: `${box.x * 100}%`,
                    top: `${box.y * 100}%`,
                    width: `${box.w * 100}%`,
                    height: `${box.h * 100}%`,
                  }}
                />
              ))
            : null}
        </div>
      </div>
      <div className="flex shrink-0 items-center gap-1 border-t border-rule bg-sheet px-1 py-1">
        <button
          type="button"
          disabled={shown <= 0}
          onClick={() => turn(shown - 1)}
          className="inline-flex min-h-11 items-center gap-1 px-2 text-sm transition-transform duration-150 ease-out active:scale-[0.96] disabled:opacity-40"
        >
          <ChevronLeft className="size-4" />
          Anterior
        </button>
        <button
          type="button"
          onClick={() => turn(spot.page)}
          className="min-w-0 flex-1 text-center text-sm"
        >
          <span className="block">
            {shown + 1} / {spot.pages}
          </span>
          <span className="block text-xs text-muted">{onHit ? "Acá está la palabra" : "Volver a la palabra"}</span>
        </button>
        <button
          type="button"
          disabled={shown >= spot.pages - 1}
          onClick={() => turn(shown + 1)}
          className="inline-flex min-h-11 items-center gap-1 px-2 text-sm transition-transform duration-150 ease-out active:scale-[0.96] disabled:opacity-40"
        >
          Siguiente
          <ChevronRight className="size-4" />
        </button>
      </div>
    </div>
  );
}