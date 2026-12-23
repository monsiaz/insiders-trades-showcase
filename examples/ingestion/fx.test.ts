import { expect, test } from "vitest";

import { fxTable } from "./fx";

const fx = fxTable({ RKR: { "2026-03-02": 0.25, "2026-03-06": 0.26 } });

test("uses the fixing of the day", () => {
  expect(fx.eurPer("RKR", "2026-03-06")).toBe(0.26);
});

test("falls back to the last fixing before a day without one", () => {
  expect(fx.eurPer("RKR", "2026-03-05")).toBe(0.25);
  expect(fx.eurPer("RKR", "2026-03-08")).toBe(0.26);
});

test("has no rate before the first fixing or for an unknown currency", () => {
  expect(fx.eurPer("RKR", "2026-03-01")).toBeUndefined();
  expect(fx.eurPer("XTS", "2026-03-06")).toBeUndefined();
});

test("converts euros at par without a table entry", () => {
  expect(fx.eurPer("EUR", "2026-03-06")).toBe(1);
});
