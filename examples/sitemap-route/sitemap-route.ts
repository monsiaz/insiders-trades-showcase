import type { PageFacts } from "../indexability/indexability";
import { sitemapEntries, type SitemapEntry } from "../indexability/sitemap-entries";

const XML_ESCAPES: Record<string, string> = { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&apos;" };

const escapeXml = (text: string) => text.replace(/[&<>"']/g, (char) => XML_ESCAPES[char]!);

function urlset(entries: SitemapEntry[]): string {
  const urls = entries
    .map(({ loc, lastmod }) => `<url><loc>${escapeXml(loc)}</loc><lastmod>${lastmod}</lastmod></url>`)
    .join("");
  return `<?xml version="1.0" encoding="UTF-8"?><urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">${urls}</urlset>`;
}

function unavailable(): Response {
  return new Response("sitemap temporarily unavailable", {
    status: 503,
    headers: { "Retry-After": "300", "Cache-Control": "no-store" },
  });
}

/**
 * An empty 200 tells a crawler every page of the family is gone, and the CDN would
 * keep saying so. A failed or empty read answers 503 instead: the crawler keeps
 * the last good sitemap and comes back.
 */
export async function sitemapResponse(origin: string, readPages: () => Promise<PageFacts[]>): Promise<Response> {
  let pages: PageFacts[];
  try {
    pages = await readPages();
  } catch {
    return unavailable();
  }

  const entries = sitemapEntries(origin, pages);
  if (entries.length === 0) return unavailable();

  return new Response(urlset(entries), {
    headers: {
      "Content-Type": "application/xml; charset=utf-8",
      "Cache-Control": "public, max-age=0, s-maxage=3600",
    },
  });
}
