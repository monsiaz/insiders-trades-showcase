import type { NormalisedFiling, ParsedFiling, RoleFamily } from "./filing";

const ROLE_FAMILIES: ReadonlyArray<[RegExp, RoleFamily]> = [
  [/closely associated|spouse|related/i, "related_person"],
  [/chief|managing director|executive/i, "executive"],
  [/board|director|chair/i, "board"],
];

export function roleFamily(roleTitle: string): RoleFamily {
  return ROLE_FAMILIES.find(([pattern]) => pattern.test(roleTitle))?.[1] ?? "other";
}

function collapseSpaces(text: string): string {
  return text.trim().replace(/\s+/g, " ");
}

export function normalise(market: string, filing: ParsedFiling): NormalisedFiling {
  return {
    ...filing,
    market,
    issuer: collapseSpaces(filing.issuer),
    insider: collapseSpaces(filing.insider),
    roleTitle: collapseSpaces(filing.roleTitle),
    isin: filing.isin.replace(/\s/g, "").toUpperCase(),
    role: roleFamily(filing.roleTitle),
  };
}
