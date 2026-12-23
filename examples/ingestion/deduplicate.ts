import type { NormalisedFiling } from "./filing";

export interface Deduplicated {
  filings: NormalisedFiling[];
  superseded: number;
}

/**
 * Regulators republish a notice under the same reference when it is amended.
 * The latest publication wins; the earlier ones are counted, not stored twice.
 */
export function keepLatestPublication(filings: NormalisedFiling[]): Deduplicated {
  const latestByReference = new Map<string, NormalisedFiling>();

  for (const filing of filings) {
    const known = latestByReference.get(filing.reference);
    if (!known || filing.publishedAt > known.publishedAt) {
      latestByReference.set(filing.reference, filing);
    }
  }

  return {
    filings: [...latestByReference.values()],
    superseded: filings.length - latestByReference.size,
  };
}
