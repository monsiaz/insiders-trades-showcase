import type { IsoInstant, NormalisedFiling } from "./filing";
import { isValidIsin } from "./isin";

export type RejectionReason =
  | "unparseable"
  | "invalid_isin"
  | "non_positive_quantity"
  | "non_positive_price"
  | "traded_in_future"
  | "published_before_trade"
  | "no_fx_rate";

export interface Rejection {
  reference: string | null;
  reason: RejectionReason;
}

export function qualityIssue(filing: NormalisedFiling, now: IsoInstant): RejectionReason | null {
  if (!isValidIsin(filing.isin)) return "invalid_isin";
  if (!(filing.shares > 0)) return "non_positive_quantity";
  if (!(filing.unitPrice.amount > 0)) return "non_positive_price";
  if (filing.tradedOn > now.slice(0, 10)) return "traded_in_future";
  if (filing.publishedAt.slice(0, 10) < filing.tradedOn) return "published_before_trade";
  return null;
}

const MAX_REJECTED_SHARE = 0.25;

/**
 * Many rejected rows in one batch means the source changed its format, not that
 * insiders filed nonsense. Such a batch is held for a human instead of written.
 */
export function mustHoldBatch(fetched: number, rejected: number): boolean {
  return fetched > 0 && rejected / fetched > MAX_REJECTED_SHARE;
}
