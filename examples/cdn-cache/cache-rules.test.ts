import { expect, test } from "vitest";

import { CACHE_RULES, cacheControl } from "./cache-rules";

const anonymous = { signedIn: false };

const SAMPLES: Record<string, { path: string; header: string }> = {
  account: { path: "/account/settings/", header: "private, no-store" },
  api: { path: "/api/v1/filings", header: "private, no-store" },
  sitemap: { path: "/sitemap-companies.xml", header: "public, max-age=0, s-maxage=3600" },
  home: { path: "/", header: "public, max-age=0, s-maxage=1800, stale-while-revalidate=43200" },
  listing: { path: "/companies/page/3/", header: "public, max-age=0, s-maxage=300, stale-while-revalidate=3600" },
  entity: { path: "/company/zenda-brewing/", header: "public, max-age=0, s-maxage=900, stale-while-revalidate=43200" },
  editorial: { path: "/glossary/lock-up/", header: "public, max-age=0, s-maxage=21600, stale-while-revalidate=604800" },
};

test("every route family has a sample, so a new rule cannot ship untested", () => {
  expect(CACHE_RULES.map((rule) => rule.family).sort()).toEqual(Object.keys(SAMPLES).sort());
});

test.each(Object.entries(SAMPLES))("%s", (family, { path, header }) => {
  expect(CACHE_RULES.find((rule) => rule.pattern.test(path))?.family).toBe(family);
  expect(cacheControl(path, anonymous)).toBe(header);
});

test("caches the French page like its English twin", () => {
  expect(cacheControl("/fr/company/zenda-brewing/", anonymous)).toBe(cacheControl("/company/zenda-brewing/", anonymous));
  expect(cacheControl("/fr/", anonymous)).toBe(cacheControl("/", anonymous));
});

test("never shares a response rendered for a signed-in visitor", () => {
  for (const { path } of Object.values(SAMPLES)) {
    expect(cacheControl(path, { signedIn: true })).toBe("private, no-store");
  }
});

test("does not cache a route nobody classified", () => {
  expect(cacheControl("/labs/new-thing/", anonymous)).toBe("private, no-store");
  expect(cacheControl("/company/zenda-brewing/filings/2026/", anonymous)).toBe("private, no-store");
});

test("keeps the per-visitor families above the shared ones", () => {
  const firstShared = CACHE_RULES.findIndex((rule) => rule.policy.shared);
  expect(CACHE_RULES.slice(firstShared).every((rule) => rule.policy.shared)).toBe(true);
});
