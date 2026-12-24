<picture>
  <source media="(prefers-color-scheme: dark)" srcset="assets/header-dark.svg">
  <img src="assets/header-light.svg" alt="Insiders Trades: how the product is engineered" width="100%">
</picture>

# insiders-trades-showcase

[Insiders Trades](https://insiders-trades.com) reads the transactions that company insiders file with their regulator, every day, in 46 markets. It puts them in one format, converts the amounts to euros, and publishes a page per company and per insider, a ranking, an API and an MCP server.

The product's code is private. This repository shows how it is built: the architecture, the layout of the codebase, the decisions behind it, and five small modules that run.

Live site: https://insiders-trades.com. Built by [Azcode](https://azcode.tech/en/).

## Input and output

Five modules under `examples/`:

- [`examples/ingestion`](examples/ingestion): a typed pipeline that fetches, parses, normalises, deduplicates, converts currency and applies a quality gate. One adapter, for a regulator that does not exist, reads a fixture file.
- [`examples/indexability`](examples/indexability): one predicate shared by the robots meta tag and the sitemap entries, with a test that the two agree on every page.
- [`examples/sitemap-route`](examples/sitemap-route): a sitemap response that answers 503 when the read fails or returns nothing.
- [`examples/cdn-cache`](examples/cdn-cache): the cache policy table by route family and the `Cache-Control` header it produces.
- [`examples/ci-scope`](examples/ci-scope): the function that decides which gates run for a diff, and a small CLI around it.

Three notes under `docs/`:

- [Architecture](docs/architecture.md): layers, rendering, the read path.
- [SEO engineering](docs/seo-engineering.md): indexability, sitemaps, locales.
- [Operations](docs/operations.md): deploys, scheduled jobs, CI, the journal.

## Stack and requirements

Stack: Next.js 16 (App Router), React 19, TypeScript in strict mode, Prisma, PostgreSQL 17, Tailwind CSS 4, Vitest, Playwright. One server runs the app in two slots, blue and green, with a CDN in front.

The examples need Node 22 or later.

### From a regulator's filing to a page

<p align="center">
<picture>
  <source media="(prefers-color-scheme: dark)" srcset="assets/architecture-dark.svg">
  <img src="assets/architecture-light.svg" alt="Data flow: regulators' public filings, ingest workers, normalisation and quality gates, Postgres, Next.js app, CDN, then browsers, crawlers, API and MCP clients. Scheduled jobs trigger the ingest and refresh snapshots. CI on self-hosted runners builds and deploys the app." width="634">
</picture>
</p>

1. **Fetch.** A scheduled job starts the worker of one regulator. The worker asks for what was published since its last run.
2. **Parse.** The worker's adapter reads the regulator's own format into typed fields. A notice it cannot read is recorded as rejected and the batch continues.
3. **Normalise.** One code path turns every parsed notice into the same filing model: market, issuer, insider, role family, side, quantity, price, dates. Where a regulator publishes amendments, the amended notice replaces the one it corrects.
4. **Convert and gate.** The amount is kept in its currency and converted to euros at a dated rate. Checks reject single rows that do not hold together. A source that keeps failing is switched off until someone looks at it.
5. **Store and precompute.** Accepted filings go to Postgres. Scheduled jobs compute the aggregates that listings and rankings need and store them as snapshots, so a page view reads one row.
6. **Render and serve.** Next.js renders the page statically and revalidates the pages a new filing touches. The CDN caches it under the policy of its route family, and the page enters a sitemap once the indexability rule accepts it.

### How the codebase is laid out

Two levels of the product's repository, with a few folder names made generic.

- `src/`
  - `app/` routes: localised pages, API v1, MCP endpoint, sitemaps, robots
  - `components/` server and client components, grouped by domain
  - `lib/` domain logic by feature (ingestion, filings, fx, seo, cache, api); never imports `app` or `components`
  - `data/` JSON datasets imported by the app
  - `proxy.ts` locale routing and cache headers
- `prisma/`
  - `schema.prisma` one schema, read through one client module
  - `migrations/` sequential SQL, forward only
- `scripts/`
  - `ingest/` one worker per regulator, safe to run again
  - `ci/` gate scope, related tests, gates on a clean clone
  - `ops/` deploy, crontab rendering, journal
  - `seo/` link crawl, redirect and crawler reports
  - `research/` offline studies, never imported by the app
- `ops/` job and cron schedules as data, host configuration
- `tests/`
  - `e2e/` Playwright end-to-end runs
  - `regression/` HTTP checks against a running site
- `workers/` inbound email worker
- `docs/` architecture, performance, SEO, security, reviews
- `.github/workflows/` CI, deploy, rollback, cache warm-up
- `JOURNAL.md` one line per deploy, decision or incident
- `SHIPPED.md` what was asked, what shipped, with the commit

Unit tests sit next to the file they test.

### Decisions, and the reason for each

**SEO routes fail closed.** A sitemap that cannot read its pages answers 503 with `Retry-After`. An empty 200 tells a crawler that every page of the family is gone, and the CDN keeps repeating it. See [`examples/sitemap-route`](examples/sitemap-route).

**One indexability rule per page type.** The robots meta tag and the sitemap call the same function. With two copies of the rule, a page ends up listed in a sitemap and marked noindex. See [`examples/indexability`](examples/indexability).

**Edge caching by route family.** One table maps each family of routes to a cache policy, and a test fails when a family has no sample. A route nobody classified and any response to a signed-in visitor get `private, no-store`. See [`examples/cdn-cache`](examples/cdn-cache).

**Snapshots instead of aggregates at request time.** Listings and rankings read a precomputed row. A missing snapshot renders the empty state and is not cached as a result.

**CI on self-hosted runners.** The runners are capped in CPU and memory so the site keeps priority, which makes every gate a cost. A script reads the diff and picks the gates: a pull request runs what its change can break, the night runs the full suite and the build. See [`examples/ci-scope`](examples/ci-scope).

**Gates run on a clean clone.** Before a branch is called green, the same commands as CI run on a fresh clone of the commit. A working tree with leftover files or a parent `node_modules` passes checks that CI fails.

**A journal and a ledger.** `JOURNAL.md` takes one line per deploy, decision or incident, with a pull request, a commit or a URL as proof. `SHIPPED.md` lists each request and the commit that delivered it. The question "is it live" is answered from the file.

## Run

```sh
npm install
npm test
npm run typecheck
git diff --name-only origin/main... \
  | npm run -s ci:scope pull_request
```

## Result

On 23 December 2026 the [facts page](https://insiders-trades.com/facts/) of the site counted 9,974,763 declarations from 66,019 issuers and 547,565 insiders.

- [Method](https://insiders-trades.com/methodologie/), [facts and open datasets](https://insiders-trades.com/facts/), [source status](https://insiders-trades.com/status/)
- [API documentation](https://insiders-trades.com/docs/) and [MCP server](https://insiders-trades.com/mcp/)

## Limits

- The modules were written for this repository with a fictional regulator and toy data. They show the patterns, and contain no production code, source list or ranking logic.
- The values in these modules (cache durations, rejection limit, gate names) are illustrative.

## Licence

Text and images: all rights reserved. Code under `examples/`: MIT. See [LICENSE](LICENSE).
