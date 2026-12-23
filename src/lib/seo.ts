import type { AhiraMag } from "@/data/ahira";
import type { Publication } from "@/data/publications";
import { coverUrl } from "@/lib/archive";

export const SITE_ORIGIN = "https://diariosyrevistas.grok.me";
const FALLBACK_IMAGE = `${SITE_ORIGIN}/og.png`;

function clip(text: string, max = 170): string {
  const clean = text.replace(/\s+/g, " ").trim();
  if (clean.length <= max) return clean;
  const cut = clean.slice(0, max - 1);
  const space = cut.lastIndexOf(" ");
  return `${(space > 80 ? cut.slice(0, space) : cut).trimEnd()}…`;
}

export function pageMeta(opts: {
  title: string;
  description: string;
  path: string;
  image?: string;
}) {
  const url = new URL(opts.path, SITE_ORIGIN).href;
  const image = opts.image || FALLBACK_IMAGE;
  return {
    meta: [
      { title: opts.title },
      { name: "description", content: opts.description },
      { property: "og:title", content: opts.title },
      { property: "og:description", content: opts.description },
      { property: "og:url", content: url },
      { property: "og:image", content: image },
    ],
    links: [{ rel: "canonical", href: url }],
  };
}

export function publicationMeta(pub: Publication) {
  return pageMeta({
    title: `${pub.name} · Diarios y revistas`,
    description: clip(`${pub.name}, ${pub.city}, ${pub.years}. ${pub.blurb}`),
    path: `/p/${pub.slug}`,
    image: pub.cover ? coverUrl(pub.cover) : undefined,
  });
}

export function ahiraMeta(mag: AhiraMag) {
  return pageMeta({
    title: `${mag.name} · Ahira`,
    description: clip(`${mag.name}, ${mag.years}. ${mag.blurb}`),
    path: `/ahira/${mag.slug}`,
    image: mag.cover || undefined,
  });
}
