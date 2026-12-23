import { indexability, type PageFacts } from "./indexability";

export interface SitemapEntry {
  loc: string;
  lastmod: string;
}

export function sitemapEntries(origin: string, pages: PageFacts[]): SitemapEntry[] {
  return pages
    .filter((page) => indexability(page).indexable)
    .map((page) => ({ loc: new URL(page.path, origin).href, lastmod: page.updatedOn }));
}
