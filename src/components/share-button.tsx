import { useEffect, useRef, useState } from "react";
import { Check, Copy, Facebook, Mail, MessageCircle, Share2, Twitter } from "lucide-react";

export function buildShareUrl(id: string, current?: { shown: number; hit: number } | null): string {
  const url = new URL(window.location.href);
  if (url.hostname === "www.diariosyrevistas.com.ar") {
    url.protocol = "https:";
    url.hostname = "diariosyrevistas.com.ar";
  }
  if (url.searchParams.get("item") !== id) url.searchParams.set("item", id);
  if (current) {
    if (current.shown !== current.hit) url.searchParams.set("hoja", String(current.shown + 1));
    else if (url.searchParams.has("hoja")) url.searchParams.delete("hoja");
  }
  return url.toString();
}

export function readSharedPage(): number | null {
  const raw = new URLSearchParams(window.location.search).get("hoja");
  if (!raw || !/^\d{1,4}$/.test(raw)) return null;
  const value = Number(raw);
  return value >= 1 ? value - 1 : null;
}

type ShareData = { title: string; url: string };

export function ShareButton({ getData }: { getData: () => ShareData }) {
  const [data, setData] = useState<ShareData | null>(null);
  const [status, setStatus] = useState<"idle" | "copied" | "failed">("idle");
  const root = useRef<HTMLDivElement>(null);
  const button = useRef<HTMLButtonElement>(null);
  const firstLink = useRef<HTMLAnchorElement>(null);
  const sharing = useRef(false);
  const open = data !== null;

  useEffect(() => {
    if (!open) return;
    firstLink.current?.focus();
    const outside = (event: PointerEvent) => {
      if (!root.current?.contains(event.target as Node)) setData(null);
    };
    const key = (event: KeyboardEvent) => {
      if (event.key !== "Escape") return;
      event.preventDefault();
      event.stopImmediatePropagation();
      setData(null);
      button.current?.focus();
    };
    document.addEventListener("pointerdown", outside);
    window.addEventListener("keydown", key, true);
    return () => {
      document.removeEventListener("pointerdown", outside);
      window.removeEventListener("keydown", key, true);
    };
  }, [open]);

  useEffect(() => {
    if (status !== "copied") return;
    const timer = window.setTimeout(() => {
      setData(null);
      setStatus("idle");
    }, 1800);
    return () => window.clearTimeout(timer);
  }, [status]);

  const showMenu = (value: ShareData) => {
    setStatus("idle");
    setData(value);
  };

  const share = () => {
    if (data) {
      setData(null);
      return;
    }
    const value = getData();
    if (typeof navigator.share === "function") {
      let supported = true;
      try {
        if (typeof navigator.canShare === "function") supported = navigator.canShare(value);
      } catch {
        supported = false;
      }
      if (supported) {
        if (sharing.current) return;
        sharing.current = true;
        try {
          void navigator
            .share(value)
            .catch((error: unknown) => {
              if (error && typeof error === "object" && "name" in error && error.name === "AbortError") return;
              showMenu(value);
            })
            .finally(() => {
              sharing.current = false;
            });
        } catch {
          sharing.current = false;
          showMenu(value);
        }
        return;
      }
    }
    showMenu(value);
  };

  const copy = async () => {
    if (!data) return;
    try {
      await navigator.clipboard.writeText(data.url);
      setStatus("copied");
    } catch {
      const previous = document.activeElement as HTMLElement | null;
      const input = document.createElement("textarea");
      input.value = data.url;
      input.setAttribute("readonly", "");
      input.style.position = "fixed";
      input.style.opacity = "0";
      root.current?.appendChild(input);
      let copied = false;
      try {
        input.select();
        copied = document.execCommand("copy");
      } catch {
        copied = false;
      }
      input.remove();
      previous?.focus();
      setStatus(copied ? "copied" : "failed");
    }
  };

  const row = "flex min-h-11 w-full items-center gap-3 px-3 text-left text-sm hover:bg-ink hover:text-paper focus-visible:bg-ink focus-visible:text-paper focus-visible:outline-none";

  return (
    <div
      ref={root}
      className="flex shrink-0"
      onBlur={(event) => {
        if (event.relatedTarget && !event.currentTarget.contains(event.relatedTarget as Node)) setData(null);
      }}
    >
      <button
        ref={button}
        type="button"
        aria-label="Compartir"
        title="Compartir"
        aria-expanded={open}
        aria-controls={open ? "reader-share-menu" : undefined}
        onClick={share}
        className="inline-flex h-11 w-9 shrink-0 items-center justify-center gap-1 text-sm transition-transform duration-150 ease-out active:scale-[0.96] sm:w-auto sm:px-2"
      >
        <Share2 className="size-4" />
        <span className="hidden sm:inline">Compartir</span>
      </button>
      {data ? (
        <div
          id="reader-share-menu"
          role="group"
          aria-label="Compartir esta página"
          className="absolute top-full right-3 z-30 mt-1 flex w-64 max-w-[calc(100vw-1.5rem)] flex-col border border-ink bg-sheet py-1 text-ink shadow-lg"
        >
          <a
            ref={firstLink}
            className={row}
            href={`https://wa.me/?text=${encodeURIComponent(`${data.title}\n${data.url}`)}`}
            target="_blank"
            rel="noopener noreferrer"
            onClick={() => setData(null)}
          >
            <MessageCircle className="size-4" />
            WhatsApp
          </a>
          <button type="button" className={row} onClick={() => void copy()}>
            {status === "copied" ? <Check className="size-4" /> : <Copy className="size-4" />}
            <span aria-live="polite">{status === "copied" ? "Link copiado" : "Copiar link"}</span>
          </button>
          {status === "failed" ? (
            <div className="px-3 py-2 text-xs">
              <p className="mb-1">No se pudo copiar. Seleccioná el link y copialo.</p>
              <input
                readOnly
                aria-label="Link para copiar"
                value={data.url}
                onFocus={(event) => event.currentTarget.select()}
                className="w-full border border-rule bg-paper p-2"
              />
            </div>
          ) : null}
          <a
            className={row}
            href={`https://twitter.com/intent/tweet?text=${encodeURIComponent(data.title)}&url=${encodeURIComponent(data.url)}`}
            target="_blank"
            rel="noopener noreferrer"
            onClick={() => setData(null)}
          >
            <Twitter className="size-4" />
            X
          </a>
          <a
            className={row}
            href={`https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(data.url)}`}
            target="_blank"
            rel="noopener noreferrer"
            onClick={() => setData(null)}
          >
            <Facebook className="size-4" />
            Facebook
          </a>
          <a
            className={row}
            href={`mailto:?subject=${encodeURIComponent(data.title)}&body=${encodeURIComponent(`${data.title}\n${data.url}`)}`}
            onClick={() => setData(null)}
          >
            <Mail className="size-4" />
            Correo
          </a>
        </div>
      ) : null}
    </div>
  );
}
