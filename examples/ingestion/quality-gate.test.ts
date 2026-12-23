import { expect, test } from "vitest";

import type { NormalisedFiling } from "./filing";
import { mustHoldBatch, qualityIssue } from "./quality-gate";

const NOW = "2026-03-20T06:00:00.000Z";

const purchase: NormalisedFiling = {
  market: "XRUR",
  reference: "RMA-2026-00412",
  issuer: "Zenda Brewing AG",
  isin: "RR0004100275",
  insider: "Flavia Strelsau",
  roleTitle: "Chief Financial Officer",
  role: "executive",
  side: "buy",
  shares: 12_500,
  unitPrice: { amount: 41.2, currency: "RKR" },
  tradedOn: "2026-03-03",
  publishedAt: "2026-03-05T07:12:00.000Z",
};

test("passes a coherent filing", () => {
  expect(qualityIssue(purchase, NOW)).toBeNull();
});

test.each([
  ["invalid_isin", { isin: "RR0004100270" }],
  ["non_positive_quantity", { shares: 0 }],
  ["non_positive_quantity", { shares: Number.NaN }],
  ["non_positive_price", { unitPrice: { amount: 0, currency: "RKR" } }],
  ["traded_in_future", { tradedOn: "2026-03-21", publishedAt: "2026-03-22T08:00:00.000Z" }],
  ["published_before_trade", { publishedAt: "2026-03-02T08:00:00.000Z" }],
] as const)("flags %s", (reason, change) => {
  expect(qualityIssue({ ...purchase, ...change }, NOW)).toBe(reason);
});

test("accepts a filing published on the day of the trade", () => {
  expect(qualityIssue({ ...purchase, publishedAt: "2026-03-03T17:45:00.000Z" }, NOW)).toBeNull();
});

test("holds a batch once more than a quarter of it is rejected", () => {
  expect(mustHoldBatch(100, 25)).toBe(false);
  expect(mustHoldBatch(100, 26)).toBe(true);
  expect(mustHoldBatch(0, 0)).toBe(false);
});
