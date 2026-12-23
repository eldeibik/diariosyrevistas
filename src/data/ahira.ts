import raw from "./ahira-mags.json";

export type AhiraMag = {
  slug: string;
  name: string;
  years: string;
  from: number;
  to: number;
  blurb: string;
  cover: string;
};

export const ahiraMags: AhiraMag[] = (raw as AhiraMag[])
  .slice()
  .sort((a, b) => a.name.localeCompare(b.name, "es"));

const bySlug = new Map(ahiraMags.map((mag) => [mag.slug, mag]));

const SPOTLIGHT = [
  "crisis",
  "panorama",
  "primera-plana",
  "los-libros",
  "punto-de-vista",
  "martin-fierro",
];

export const ahiraSpotlight: AhiraMag[] = SPOTLIGHT.flatMap((slug) => {
  const mag = bySlug.get(slug);
  return mag ? [mag] : [];
});

export function getAhiraMag(slug: string): AhiraMag | undefined {
  return bySlug.get(slug);
}
