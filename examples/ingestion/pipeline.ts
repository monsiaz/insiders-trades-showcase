import { keepLatestPublication } from "./deduplicate";
import type { Filing, IsoDate, IsoInstant, NormalisedFiling, ParsedFiling } from "./filing";
import type { FxTable } from "./fx";
import { normalise } from "./normalise";
import { mustHoldBatch, qualityIssue, type Rejection } from "./quality-gate";

export class ParseError extends Error {
  constructor(
    message: string,
    readonly reference: string | null,
  ) {
    super(message);
    this.name = "ParseError";
  }
}

export interface RegulatorAdapter<Raw> {
  market: string;
  fetch(since: IsoDate): Promise<Raw[]>;
  /** Throws ParseError on a notice it cannot read. */
  parse(raw: Raw): ParsedFiling;
}

export interface IngestionContext {
  since: IsoDate;
  now: IsoInstant;
  fx: FxTable;
}

export interface IngestionReport {
  market: string;
  fetched: number;
  superseded: number;
  accepted: Filing[];
  rejected: Rejection[];
  held: boolean;
}

const roundToCents = (amount: number) => Math.round(amount * 100) / 100;

export async function ingest<Raw>(
  adapter: RegulatorAdapter<Raw>,
  { since, now, fx }: IngestionContext,
): Promise<IngestionReport> {
  const notices = await adapter.fetch(since);
  const rejected: Rejection[] = [];
  const parsed: NormalisedFiling[] = [];

  for (const notice of notices) {
    try {
      parsed.push(normalise(adapter.market, adapter.parse(notice)));
    } catch (error) {
      if (!(error instanceof ParseError)) throw error;
      rejected.push({ reference: error.reference, reason: "unparseable" });
    }
  }

  const { filings, superseded } = keepLatestPublication(parsed);
  const accepted: Filing[] = [];

  for (const filing of filings) {
    const issue = qualityIssue(filing, now);
    if (issue) {
      rejected.push({ reference: filing.reference, reason: issue });
      continue;
    }

    const eurPerUnit = fx.eurPer(filing.unitPrice.currency, filing.tradedOn);
    if (eurPerUnit === undefined) {
      rejected.push({ reference: filing.reference, reason: "no_fx_rate" });
      continue;
    }

    const nativeAmount = roundToCents(filing.shares * filing.unitPrice.amount);
    accepted.push({
      ...filing,
      nativeValue: { amount: nativeAmount, currency: filing.unitPrice.currency },
      valueEur: roundToCents(nativeAmount * eurPerUnit),
    });
  }

  return {
    market: adapter.market,
    fetched: notices.length,
    superseded,
    accepted,
    rejected,
    held: mustHoldBatch(notices.length, rejected.length),
  };
}
