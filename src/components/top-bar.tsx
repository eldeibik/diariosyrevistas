import { Link } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { readSaved, SAVED_EVENT } from "@/lib/saved";

export function TopBar() {
  const [saved, setSaved] = useState<number | null>(null);

  useEffect(() => {
    const sync = () => setSaved(readSaved().length);
    sync();
    window.addEventListener(SAVED_EVENT, sync);
    window.addEventListener("storage", sync);
    return () => {
      window.removeEventListener(SAVED_EVENT, sync);
      window.removeEventListener("storage", sync);
    };
  }, []);

  return (
    <header className="border-b border-ink bg-ink text-paper">
      <div className="mx-auto flex max-w-6xl items-center justify-between gap-4 px-4 py-3">
        <Link to="/" className="flex min-w-0 items-center gap-2">
          <span className="size-2 shrink-0 bg-stamp" aria-hidden="true" />
          <span className="nameplate text-lg italic leading-none sm:text-2xl lg:text-3xl">Diarios y revistas</span>
        </Link>
        <nav className="flex items-center gap-3 text-sm sm:gap-4">
          <Link to="/ahira" search={{ q: "", year: "" }} className="inline-flex min-h-11 items-center">
            Ahira
          </Link>
          <Link to="/iai" className="inline-flex min-h-11 items-center">
            IAI
          </Link>
          <Link to="/americalee" className="inline-flex min-h-11 items-center">
            AméricaLee
          </Link>
          <Link to="/mapa" className="inline-flex min-h-11 items-center">
            Mapa
          </Link>
          <Link to="/guardados" className="inline-flex min-h-11 items-center">
            Guardados{saved ? ` ${saved}` : ""}
          </Link>
          <a
            href="https://archive.org"
            target="_blank"
            rel="noreferrer"
            className="hidden min-h-11 items-center text-paper/80 sm:inline-flex"
          >
            Archive.org
          </a>
        </nav>
      </div>
    </header>
  );
}
