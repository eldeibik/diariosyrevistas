import raw from "./americalee.json";

export type AleEjemplar = {
  titulo: string;
  fecha: string;
  pdf: string;
  url: string;
};

export type AleTitle = {
  slug: string;
  id: number;
  titulo: string;
  subtitulo: string | null;
  lugar: string | null;
  anios: string;
  cobertura: string | null;
  numeros: number;
  url: string;
  portada: string | null;
  indice_tipo: string | null;
  indice_pdf: string[] | null;
  tipo: string | null;
  ejemplares: AleEjemplar[];
};

export const americaleeTitles: AleTitle[] = (raw as AleTitle[])
  .slice()
  .sort((a, b) => a.titulo.localeCompare(b.titulo, "es"));

const bySlug = new Map(americaleeTitles.map((title) => [title.slug, title]));

export function getAmericalee(slug: string): AleTitle | undefined {
  return bySlug.get(slug);
}

export function aleCountLabel(count: number): string {
  return count === 1 ? "1 número" : `${count} números`;
}

const MONTHS = [
  "enero",
  "febrero",
  "marzo",
  "abril",
  "mayo",
  "junio",
  "julio",
  "agosto",
  "septiembre",
  "octubre",
  "noviembre",
  "diciembre",
];

export function aleFecha(value: string): string {
  const full = /^(\d{4})-(\d{2})-(\d{2})$/.exec(value);
  if (full) {
    const month = Number(full[2]);
    const day = Number(full[3]);
    if (month >= 1 && month <= 12 && day >= 1 && day <= 31) return `${day} de ${MONTHS[month - 1]} de ${full[1]}`;
  }
  const monthOnly = /^(\d{4})-(\d{2})$/.exec(value);
  if (monthOnly) {
    const month = Number(monthOnly[2]);
    if (month >= 1 && month <= 12) return `${MONTHS[month - 1]} de ${monthOnly[1]}`;
  }
  return value;
}
