export type IsoDate = string;
export type IsoInstant = string;

export type Side = "buy" | "sell";

export type RoleFamily = "executive" | "board" | "related_person" | "other";

export interface Money {
  amount: number;
  currency: string;
}

export interface ParsedFiling {
  reference: string;
  issuer: string;
  isin: string;
  insider: string;
  roleTitle: string;
  side: Side;
  shares: number;
  unitPrice: Money;
  tradedOn: IsoDate;
  publishedAt: IsoInstant;
}

export interface NormalisedFiling extends ParsedFiling {
  market: string;
  role: RoleFamily;
}

export interface Filing extends NormalisedFiling {
  nativeValue: Money;
  valueEur: number;
}
