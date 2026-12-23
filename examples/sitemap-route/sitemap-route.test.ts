import { expect, test } from "vitest";

import type { PageFacts } from "../indexability/indexability";
import { sitemapResponse } from "./sitemap-route";

const ORIGIN = "https://example.test";

const zenda: PageFacts = {
  path: "/company/zenda-brewing/",
  canonicalPath: "/company/zenda-brewing/",
  status: "published",
  filingCount: 14,
  updatedOn: "2026-03-18",
};

test("serves the indexable pages as a cacheable urlset", async () => {
  const response = await sitemapResponse(ORIGIN, async () => [zenda, { ...zenda, path: "/company/zenda/" }]);

  expect(response.status).toBe(200);
  expect(response.headers.get("Content-Type")).toBe("application/xml; charset=utf-8");
  expect(response.headers.get("Cache-Control")).toBe("public, max-age=0, s-maxage=3600");
  expect(await response.text()).toBe(
    '<?xml version="1.0" encoding="UTF-8"?><urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">' +
      "<url><loc>https://example.test/company/zenda-brewing/</loc><lastmod>2026-03-18</lastmod></url></urlset>",
  );
});

test("escapes a path that would break the XML", async () => {
  const path = "/search/?issuer=zenda&side=buy";
  const response = await sitemapResponse(ORIGIN, async () => [{ ...zenda, path, canonicalPath: path }]);

  expect(await response.text()).toContain("<loc>https://example.test/search/?issuer=zenda&amp;side=buy</loc>");
});

test("answers 503 and forbids caching when the read fails", async () => {
  const response = await sitemapResponse(ORIGIN, () => Promise.reject(new Error("pool timeout")));

  expect(response.status).toBe(503);
  expect(response.headers.get("Retry-After")).toBe("300");
  expect(response.headers.get("Cache-Control")).toBe("no-store");
  expect(await response.text()).not.toContain("urlset");
});

test.each([
  ["the read returns no page", []],
  ["no page is indexable", [{ ...zenda, status: "draft" as const }]],
])("answers 503 rather than an empty urlset when %s", async (_case, pages) => {
  const response = await sitemapResponse(ORIGIN, async () => pages);

  expect(response.status).toBe(503);
  expect(response.headers.get("Cache-Control")).toBe("no-store");
});
