export interface PageFacts {
  path: string;
  canonicalPath: string;
  status: "published" | "draft" | "gone";
  filingCount: number;
  updatedOn: string;
}

export type Indexability =
  | { indexable: true }
  | { indexable: false; reason: "not_published" | "canonical_elsewhere" | "no_filings" };

/**
 * The only place that decides whether a page may be indexed. The robots meta tag
 * and the sitemap both ask it, so a page can never be listed in one and refused by the other.
 */
export function indexability(page: PageFacts): Indexability {
  if (page.status !== "published") return { indexable: false, reason: "not_published" };
  if (page.canonicalPath !== page.path) return { indexable: false, reason: "canonical_elsewhere" };
  if (page.filingCount === 0) return { indexable: false, reason: "no_filings" };
  return { indexable: true };
}
