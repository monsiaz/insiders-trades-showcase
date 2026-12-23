import { expect, test } from "vitest";

import { isValidIsin } from "./isin";

test("accepts an ISIN whose check digit matches", () => {
  expect(isValidIsin("US0378331005")).toBe(true);
  expect(isValidIsin("RR0004100275")).toBe(true);
});

test("rejects a wrong check digit, a transposition and a malformed code", () => {
  expect(isValidIsin("US0378331006")).toBe(false);
  expect(isValidIsin("US0373831005")).toBe(false);
  expect(isValidIsin("0378331005")).toBe(false);
  expect(isValidIsin("us0378331005")).toBe(false);
});
