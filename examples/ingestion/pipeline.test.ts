import { expect, test } from "vitest";

import { ruritaniaAdapter } from "./adapters/ruritania";
import type { ParsedFiling } from "./filing";
import { fxTable } from "./fx";
import { ingest, ParseError, type RegulatorAdapter } from "./pipeline";

const notices = new URL("./fixtures/ruritania-notices.json", import.meta.url);
const fx = fxTable({ RKR: { "2026-03-02": 0.25, "2026-03-09": 0.26 } });
const march = { since: "2026-03-01", now: "2026-03-20T06:00:00.000Z", fx };

test("turns a month of Ruritanian notices into filings", async () => {
  const report = await ingest(ruritaniaAdapter(notices), march);

  expect(report).toMatchObject({ market: "XRUR", fetched: 10, superseded: 1, held: false });
  expect(report.accepted).toHaveLength(7);
  expect(report.rejected).toEqual([
    { reference: "RMA-2026-00440", reason: "unparseable" },
    { reference: "RMA-2026-00436", reason: "invalid_isin" },
  ]);
});

test("keeps the amended notice, the native amount and the euro value", async () => {
  const { accepted } = await ingest(ruritaniaAdapter(notices), march);

  expect(accepted.find((filing) => filing.reference === "RMA-2026-00412")).toMatchObject({
    issuer: "Zenda Brewing AG",
    role: "executive",
    side: "buy",
    shares: 15_200,
    tradedOn: "2026-03-03",
    publishedAt: "2026-03-06T15:02:00.000Z",
    nativeValue: { amount: 626_240, currency: "RKR" },
    valueEur: 156_560,
  });
});

test("classifies roles across the vocabulary of the source", async () => {
  const { accepted } = await ingest(ruritaniaAdapter(notices), march);
  const roleOf = (reference: string) => accepted.find((filing) => filing.reference === reference)?.role;

  expect(roleOf("RMA-2026-00413")).toBe("board");
  expect(roleOf("RMA-2026-00420")).toBe("related_person");
  expect(roleOf("RMA-2026-00431")).toBe("executive");
});

test("only reads notices published since the last run", async () => {
  const report = await ingest(ruritaniaAdapter(notices), { ...march, since: "2026-03-15" });

  expect(report.fetched).toBe(3);
  expect(report.accepted.map((filing) => filing.reference)).toEqual(["RMA-2026-00447", "RMA-2026-00451"]);
});

function adapterOver(filings: Array<ParsedFiling | null>): RegulatorAdapter<ParsedFiling | null> {
  return {
    market: "XTST",
    fetch: async () => filings,
    parse(filing) {
      if (!filing) throw new ParseError("empty notice", null);
      return filing;
    },
  };
}

const rail: ParsedFiling = {
  reference: "T-1",
  issuer: "Strelsau Rail",
  isin: "RR0004188312",
  insider: "Rupert Hentzau",
  roleTitle: "Member of the supervisory board",
  side: "sell",
  shares: 4_000,
  unitPrice: { amount: 118, currency: "RKR" },
  tradedOn: "2026-03-04",
  publishedAt: "2026-03-05T08:40:00.000Z",
};

test("rejects a filing in a currency without a rate instead of guessing one", async () => {
  const report = await ingest(
    adapterOver([{ ...rail, unitPrice: { amount: 118, currency: "XTS" } }]),
    march,
  );

  expect(report.accepted).toEqual([]);
  expect(report.rejected).toEqual([{ reference: "T-1", reason: "no_fx_rate" }]);
});

test("holds a batch when the source stops making sense", async () => {
  const report = await ingest(adapterOver([rail, null, null]), march);

  expect(report.accepted).toHaveLength(1);
  expect(report.held).toBe(true);
});

test("lets a failure of the source itself surface", async () => {
  const offline: RegulatorAdapter<never> = {
    market: "XTST",
    fetch: () => Promise.reject(new Error("connection reset")),
    parse: (notice) => notice,
  };

  await expect(ingest(offline, march)).rejects.toThrow("connection reset");
});
