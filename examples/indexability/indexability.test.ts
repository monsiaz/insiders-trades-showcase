import { expect, test } from "vitest";

import { indexability, type PageFacts } from "./indexability";
import { robotsMeta } from "./robots-meta";
import { sitemapEntries } from "./sitemap-entries";

const ORIGIN = "https://example.test";

const zenda: PageFacts = {
  path: "/company/zenda-brewing/",
  canonicalPath: "/company/zenda-brewing/",
  status: "published",
  filingCount: 14,
  updatedOn: "2026-03-18",
};

const pages: PageFacts[] = [
  zenda,
  { ...zenda, path: "/company/zenda-brewing-ag/" },
  { ...zenda, path: "/company/hofbau-timber/", canonicalPath: "/company/hofbau-timber/", filingCount: 0 },
  { ...zenda, path: "/company/elphberg-shipping/", canonicalPath: "/company/elphberg-shipping/", status: "draft" },
  { ...zenda, path: "/company/black-michael-mining/", canonicalPath: "/company/black-michael-mining/", status: "gone" },
  { ...zenda, path: "/company/strelsau-rail/", canonicalPath: "/company/strelsau-rail/", filingCount: 1 },
];

test("indexes a published page that is its own canonical and has filings", () => {
  expect(indexability(zenda)).toEqual({ indexable: true });
});

test.each([
  ["/company/zenda-brewing-ag/", "canonical_elsewhere"],
  ["/company/hofbau-timber/", "no_filings"],
  ["/company/elphberg-shipping/", "not_published"],
  ["/company/black-michael-mining/", "not_published"],
])("refuses %s: %s", (path, reason) => {
  const page = pages.find((candidate) => candidate.path === path)!;
  expect(indexability(page)).toEqual({ indexable: false, reason });
});

test("lists in the sitemap exactly the pages whose robots meta says index", () => {
  const listed = new Set(sitemapEntries(ORIGIN, pages).map((entry) => entry.loc));

  for (const page of pages) {
    const saysIndex = robotsMeta(page) === "index, follow";
    expect(listed.has(ORIGIN + page.path), page.path).toBe(saysIndex);
  }
  expect([...listed]).toEqual([
    "https://example.test/company/zenda-brewing/",
    "https://example.test/company/strelsau-rail/",
  ]);
});

test("keeps links followed on a page it refuses to index", () => {
  expect(robotsMeta({ ...zenda, filingCount: 0 })).toBe("noindex, follow");
});
