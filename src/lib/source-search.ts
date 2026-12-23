import type { Issue, PubFacet } from "@/lib/archive";

export type SourceOk = {
  ok: true;
  at: number;
  stale?: boolean;
  total: number;
  page?: number;
  pages?: number;
  items: Issue[];
  facets: PubFacet[];
  aside?: string;
};

export type SourceResult = SourceOk | { ok: false };
