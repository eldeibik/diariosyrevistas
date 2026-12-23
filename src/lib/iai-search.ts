export type IaiHit = {
  magazine: string;
  slug: string;
  issue: string;
  article: string;
  author: string;
  image: string;
  link: string;
  page: string;
};

export type IaiSearchResult = { ok: true; items: IaiHit[] } | { ok: false };
