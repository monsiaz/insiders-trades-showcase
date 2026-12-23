import type { IsoDate } from "./filing";

export interface FxTable {
  eurPer(currency: string, on: IsoDate): number | undefined;
}

type DailyRates = Record<IsoDate, number>;

/**
 * A trade on a day without a fixing uses the last fixing before it.
 * A currency with no earlier fixing has no rate: the caller decides, nothing is guessed.
 */
export function fxTable(eurRates: Record<string, DailyRates>): FxTable {
  return {
    eurPer(currency, on) {
      if (currency === "EUR") return 1;

      const fixings = eurRates[currency];
      if (!fixings) return undefined;

      const lastFixingDay = Object.keys(fixings)
        .filter((day) => day <= on)
        .sort()
        .at(-1);
      return lastFixingDay === undefined ? undefined : fixings[lastFixingDay];
    },
  };
}
