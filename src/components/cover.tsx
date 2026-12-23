import { useEffect, useState } from "react";
import { coverUrl } from "@/lib/archive";

const waiting = new Map<Element, () => void>();
let watcher: IntersectionObserver | null = null;

function watch(element: Element, onNear: () => void) {
  if (typeof IntersectionObserver === "undefined") {
    onNear();
    return () => {};
  }
  watcher ??= new IntersectionObserver(
    (entries) => {
      for (const entry of entries) {
        if (!entry.isIntersecting) continue;
        waiting.get(entry.target)?.();
        waiting.delete(entry.target);
        watcher?.unobserve(entry.target);
      }
    },
    { rootMargin: "280px 0px" },
  );
  waiting.set(element, onNear);
  watcher.observe(element);
  return () => {
    waiting.delete(element);
    watcher?.unobserve(element);
  };
}

export function Cover({
  id,
  src,
  alt,
  className,
  initial,
  whenVisible = false,
  priority = false,
}: {
  id: string;
  src?: string;
  alt: string;
  className?: string;
  initial: string;
  whenVisible?: boolean;
  /** Above-the-fold covers: load eagerly with high priority. */
  priority?: boolean;
}) {
  const full = src || (id ? coverUrl(id) : "");
  const [current, setCurrent] = useState(whenVisible ? "" : full);
  const [failed, setFailed] = useState(!full);
  const [box, setBox] = useState<HTMLDivElement | null>(null);

  useEffect(() => {
    if (!whenVisible || !full || current) return;
    if (!box) return;
    return watch(box, () => setCurrent(full));
  }, [whenVisible, full, current, box]);

  return (
    <div ref={setBox} className="h-full w-full">
      {current ? (
        <img
          src={current}
          alt={alt}
          loading={priority ? "eager" : "lazy"}
          fetchPriority={priority ? "high" : undefined}
          decoding="async"
          referrerPolicy="no-referrer"
          onError={() => {
            setFailed(true);
            setCurrent("");
          }}
          className={className}
        />
      ) : (
        <div className={`flex h-full w-full items-center justify-center bg-paper text-ink ${className ?? ""}`}>
          {failed ? <span className="nameplate text-3xl italic text-ink/30">{initial.slice(0, 1)}</span> : null}
        </div>
      )}
    </div>
  );
}
