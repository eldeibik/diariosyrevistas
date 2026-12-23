import { Link } from "@tanstack/react-router";
import { Cover } from "@/components/cover";
import type { AhiraMag } from "@/data/ahira";

export function AhiraCard({ mag, year = "", compact = false }: { mag: AhiraMag; year?: string; compact?: boolean }) {
  if (compact) {
    return (
      <Link
        to="/ahira/$slug"
        params={{ slug: mag.slug }}
        search={{ q: "", year, page: 1, item: "" }}
        className="shelf-card group flex min-w-0 flex-col border border-ink/15 bg-sheet p-1.5 transition-transform duration-200 ease-out hover:-translate-y-0.5 active:scale-[0.96]"
      >
        <div className="h-16 overflow-hidden border border-rule bg-paper">
          <Cover
            id=""
            src={mag.cover}
            alt=""
            initial={mag.name}
            whenVisible
            className="h-full w-full object-cover object-top"
          />
        </div>
        <h2 className="nameplate mt-1 line-clamp-2 text-sm leading-tight">{mag.name}</h2>
      </Link>
    );
  }
  return (
    <Link
      to="/ahira/$slug"
      params={{ slug: mag.slug }}
      search={{ q: "", year, page: 1, item: "" }}
      className="shelf-card shelf-card-tall group flex min-w-0 flex-col border border-ink/15 bg-sheet p-3 transition-transform duration-200 ease-out hover:-translate-y-0.5 active:scale-[0.96]"
    >
      <div className="aspect-3/4 overflow-hidden border border-rule bg-paper">
        <Cover
          id=""
          src={mag.cover}
          alt={`Tapa de ${mag.name}`}
          initial={mag.name}
          whenVisible
          className="h-full w-full object-cover object-top"
        />
      </div>
      <p className="mt-3 text-xs tracking-widest text-muted uppercase">Ahira</p>
      <h2 className="nameplate mt-1 text-2xl text-balance wrap-break-word">{mag.name}</h2>
      <p className="text-xs text-muted">{mag.years}</p>
    </Link>
  );
}
