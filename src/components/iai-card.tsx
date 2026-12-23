import { Link } from "@tanstack/react-router";
import { Cover } from "@/components/cover";
import { iaiCountLabel, iaiDest, type IaiTitle } from "@/data/iai";

const pubSearch = { q: "", nota: "", year: "", page: 1, sort: "", item: "" } as const;
const magSearch = { q: "", year: "", page: 1, item: "" } as const;

export function IaiCard({ title, compact = false }: { title: IaiTitle; compact?: boolean }) {
  const dest = iaiDest(title);
  const className = compact
    ? "shelf-card group flex min-w-0 flex-col border border-ink/15 bg-sheet p-1.5 transition-transform duration-200 ease-out hover:-translate-y-0.5 active:scale-[0.96]"
    : "shelf-card shelf-card-tall group flex min-w-0 flex-col border border-ink/15 bg-sheet p-3 transition-transform duration-200 ease-out hover:-translate-y-0.5 active:scale-[0.96]";
  const inner = compact ? (
    <>
      <div className="h-16 overflow-hidden border border-rule bg-paper">
        <Cover
          id=""
          src={title.portada}
          alt=""
          initial={title.titulo}
          whenVisible
          className="h-full w-full object-cover object-top"
        />
      </div>
      <h2 className="nameplate mt-1 line-clamp-2 text-sm leading-tight">{title.titulo}</h2>
    </>
  ) : (
    <>
      <div className="aspect-3/4 overflow-hidden border border-rule bg-paper">
        <Cover
          id=""
          src={title.portada}
          alt={`Tapa de ${title.titulo}`}
          initial={title.titulo}
          whenVisible
          className="h-full w-full object-cover object-top"
        />
      </div>
      <p className="mt-3 text-xs tracking-widest text-muted uppercase">{title.lugar || "IAI"}</p>
      <h2 className="nameplate mt-1 text-2xl text-balance wrap-break-word">{title.titulo}</h2>
      {title.subtitulo ? <p className="text-xs text-muted">{title.subtitulo}</p> : null}
      <p className="mt-1 text-xs text-muted">{title.anios || "Sin fecha"}</p>
      <p className="text-xs text-muted">{iaiCountLabel(title.numeros)}</p>
      {dest.kind !== "self" ? <p className="text-xs text-stamp">Ya está en el sitio</p> : null}
    </>
  );

  if (dest.kind === "p") {
    return (
      <Link to="/p/$slug" params={{ slug: dest.slug }} search={pubSearch} className={className}>
        {inner}
      </Link>
    );
  }
  if (dest.kind === "ahira") {
    return (
      <Link to="/ahira/$slug" params={{ slug: dest.slug }} search={magSearch} className={className}>
        {inner}
      </Link>
    );
  }
  if (dest.kind === "mapa") {
    return (
      <Link to="/mapa" className={className}>
        {inner}
      </Link>
    );
  }
  return (
    <Link to="/iai/$slug" params={{ slug: title.slug }} search={{ q: "" }} className={className}>
      {inner}
    </Link>
  );
}
