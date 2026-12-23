import { useState } from "react";
import type { PressEntry } from "@/data/prensa-mapa";

function shortTitle(title: string): string {
  return title.split(/\s[:：]\s|\.\s/)[0];
}

export function MapCard({ item }: { item: PressEntry }) {
  const name = shortTitle(item.title);
  const [failed, setFailed] = useState(false);
  const image = item.image && !failed ? item.image : "";
  return (
    <a
      href={item.url}
      target="_blank"
      rel="noreferrer"
      className="shelf-card group flex min-w-0 flex-col border border-ink/15 bg-sheet p-1.5 transition-transform duration-200 ease-out hover:-translate-y-0.5 active:scale-[0.96]"
    >
      <div className="h-16 overflow-hidden border border-rule bg-paper">
        {image ? (
          <img
            src={image}
            alt=""
            loading="lazy"
            decoding="async"
            onError={() => setFailed(true)}
            className="h-full w-full object-cover object-top"
          />
        ) : (
          <span className="flex h-full items-end px-1.5 pb-1 text-[10px] tracking-widest text-muted uppercase">
            {item.city}
          </span>
        )}
      </div>
      <h2 className="nameplate mt-1 line-clamp-2 text-sm leading-tight">{name}</h2>
    </a>
  );
}
