import raw from "./prensa-mapa.json";

export type PressEntry = {
  title: string;
  city: string;
  years: string;
  institution: string;
  url: string;
  access: string;
  ocr: string;
  digitized: string;
  rhythm: string;
  note: string;
  here: string;
  image?: string;
};

export const pressMap = raw as PressEntry[];

export const mapOnly = pressMap.filter((item) => !item.here);
