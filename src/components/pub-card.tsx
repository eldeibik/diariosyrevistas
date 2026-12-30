import { Link } from "@tanstack/react-router";
import type { Publication } from "@/data/publications";
import { formatCount } from "@/data/publications";
import { Cover } from "@/components/cover";

export function PubCard({
  pub,
  compact = false,
  priority = false,
}: {
  pub: Publication;
  compact?: boolean;
  priority?: boolean;
}) {
  if (compact) {
    return (
      <Link
        to="/p/$slug"
        params={{ slug: pub.slug }}
        search={{ q: "", nota: "", year: "", page: 1, sort: "", item: "" }}
        className="shelf-card group flex min-w-0 flex-col border border-ink/15 bg-sheet p-1.5 transition-transform duration-200 ease-out hover:-translate-y-0.5 active:scale-[0.96]"
      >
        <div className="h-16 overflow-hidden border border-rule bg-paper">
          <Cover
            id={pub.cover}
            src={pub.coverSrc}
            alt=""
            initial={pub.masthead}
            whenVisible={!priority}
            priority={priority}
            className="h-full w-full object-cover object-top"
          />
        </div>
        <h2 className="nameplate mt-1 line-clamp-2 text-sm leading-tight">{pub.masthead}</h2>
      </Link>
    );
  }
  return (
    <Link
      to="/p/$slug"
      params={{ slug: pub.slug }}
      search={{ q: "", nota: "", year: "", page: 1, sort: "", item: "" }}
      className="group flex flex-col border border-ink/15 bg-sheet p-3 transition-transform duration-200 ease-out hover:-translate-y-0.5 active:scale-[0.96]"
    >
      <div className="aspect-video overflow-hidden border border-rule bg-paper sm:aspect-3/4">
        <Cover
          id={pub.cover}
            src={pub.coverSrc}
          alt={`Tapa de ${pub.name}`}
          initial={pub.masthead}
          priority={priority}
          className="h-full w-full object-cover object-top"
        />
      </div>
      <div className="mt-3 min-w-0">
        <div className="flex items-start justify-between gap-2">
          <p className="text-xs tracking-widest text-muted uppercase">{pub.city}</p>
          {pub.badge ? (
            <span className="shrink-0 bg-stamp/10 px-1.5 py-0.5 text-xs text-stamp">{pub.badge}</span>
          ) : null}
        </div>
        <h2 className="nameplate mt-1 text-2xl text-balance">{pub.masthead}</h2>
        <p className="text-xs text-muted">
          {pub.years} · {pub.rhythm}
        </p>
        <p className="mt-2 text-sm">
          <span className="nameplate text-lg">{formatCount(pub.editions)}</span>
          <span className="text-muted"> ediciones</span>
        </p>
      </div>
    </Link>
  );
}
