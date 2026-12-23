export type CachePolicy =
  | { shared: false }
  | { shared: true; edgeSeconds: number; staleSeconds: number };

export interface CacheRule {
  family: string;
  pattern: RegExp;
  policy: CachePolicy;
}

const MINUTE = 60;
const HOUR = 60 * MINUTE;
const DAY = 24 * HOUR;

const PER_VISITOR: CachePolicy = { shared: false };

/** First match wins, so the per-visitor families stay above anything they could overlap. */
export const CACHE_RULES: readonly CacheRule[] = [
  { family: "account", pattern: /^\/(account|portfolio|admin)(\/|$)/, policy: PER_VISITOR },
  { family: "api", pattern: /^\/api\//, policy: PER_VISITOR },
  { family: "sitemap", pattern: /^\/sitemap[\w-]*\.xml$/, policy: { shared: true, edgeSeconds: HOUR, staleSeconds: 0 } },
  { family: "home", pattern: /^\/$/, policy: { shared: true, edgeSeconds: 30 * MINUTE, staleSeconds: 12 * HOUR } },
  { family: "listing", pattern: /^\/(companies|insiders)\//, policy: { shared: true, edgeSeconds: 5 * MINUTE, staleSeconds: HOUR } },
  { family: "entity", pattern: /^\/(company|insider)\/[^/]+\/$/, policy: { shared: true, edgeSeconds: 15 * MINUTE, staleSeconds: 12 * HOUR } },
  { family: "editorial", pattern: /^\/(blog|glossary|docs)\//, policy: { shared: true, edgeSeconds: 6 * HOUR, staleSeconds: 7 * DAY } },
];

const LOCALE_PREFIX = /^\/(fr)(?=\/)/;

export function cachePolicy(pathname: string): CachePolicy {
  const unprefixed = pathname.replace(LOCALE_PREFIX, "");
  return CACHE_RULES.find((rule) => rule.pattern.test(unprefixed))?.policy ?? PER_VISITOR;
}

/**
 * A route nobody classified is not cached, and neither is any response to a
 * signed-in visitor: a shared cache must never hold a page rendered for one person.
 */
export function cacheControl(pathname: string, visitor: { signedIn: boolean }): string {
  const policy = cachePolicy(pathname);
  if (visitor.signedIn || !policy.shared) return "private, no-store";

  const directives = ["public", "max-age=0", `s-maxage=${policy.edgeSeconds}`];
  if (policy.staleSeconds > 0) directives.push(`stale-while-revalidate=${policy.staleSeconds}`);
  return directives.join(", ");
}
