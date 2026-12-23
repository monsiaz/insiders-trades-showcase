import { readFile } from "node:fs/promises";

import type { ParsedFiling, Side } from "../filing";
import { ParseError, type RegulatorAdapter } from "../pipeline";

/**
 * Ruritania does not exist. Its market authority publishes one JSON notice per
 * transaction, with day-first dates and decimal commas, like several real ones do.
 */
type RuritanianNotice = Record<string, unknown>;

const SIDES: Record<string, Side> = { ACQ: "buy", DISP: "sell" };

function text(notice: RuritanianNotice, field: string): string {
  const value = notice[field];
  if (typeof value !== "string" || value.trim() === "") {
    const reference = typeof notice.ref === "string" ? notice.ref : null;
    throw new ParseError(`missing field ${field}`, reference);
  }
  return value;
}

function decimal(notice: RuritanianNotice, field: string): number {
  const written = text(notice, field);
  if (!/^\d{1,3}(\.\d{3})*(,\d+)?$/.test(written)) {
    throw new ParseError(`${field} is not a number: ${written}`, text(notice, "ref"));
  }
  return Number(written.replaceAll(".", "").replace(",", "."));
}

function isoDate(notice: RuritanianNotice, field: string): string {
  const match = /^(\d{2})\.(\d{2})\.(\d{4})$/.exec(text(notice, field));
  if (!match) throw new ParseError(`${field} is not a date`, text(notice, "ref"));
  const [, day, month, year] = match;
  return `${year}-${month}-${day}`;
}

function instant(notice: RuritanianNotice, field: string): string {
  const moment = new Date(text(notice, field));
  if (Number.isNaN(moment.getTime())) throw new ParseError(`${field} is not a timestamp`, text(notice, "ref"));
  return moment.toISOString();
}

function parse(notice: RuritanianNotice): ParsedFiling {
  const reference = text(notice, "ref");
  const side = SIDES[text(notice, "kind")];
  if (!side) throw new ParseError(`unknown kind ${text(notice, "kind")}`, reference);

  return {
    reference,
    issuer: text(notice, "issuer"),
    isin: text(notice, "isin"),
    insider: text(notice, "person"),
    roleTitle: text(notice, "position"),
    side,
    shares: decimal(notice, "quantity"),
    unitPrice: { amount: decimal(notice, "unit_price"), currency: text(notice, "currency") },
    tradedOn: isoDate(notice, "trade_date"),
    publishedAt: instant(notice, "published"),
  };
}

export function ruritaniaAdapter(noticesFile: URL): RegulatorAdapter<RuritanianNotice> {
  return {
    market: "XRUR",
    async fetch(since) {
      const notices: unknown = JSON.parse(await readFile(noticesFile, "utf8"));
      if (!Array.isArray(notices)) throw new Error(`${noticesFile.pathname} is not a list of notices`);
      return notices.filter(
        (notice: RuritanianNotice) => typeof notice.published !== "string" || notice.published >= since,
      );
    },
    parse,
  };
}
