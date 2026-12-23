# Architecture

One Next.js application, one Postgres database, one server. The data comes in through scheduled workers and goes out as pages, a JSON API and an MCP endpoint.

## Layers

`src/lib` holds the domain logic, grouped by feature. It never imports from `src/app` or `src/components`. Components never import the database client. ESLint enforces both rules without exemptions, so a page cannot grow its own query and a query cannot depend on a component.

Pages, API routes and MCP tools call the same functions in `src/lib`. A filter or a count has one implementation, and the three surfaces return the same answer.

## Write path

Each regulator has one adapter. The adapter knows the format of its source and nothing else: it fetches what is new and parses it into typed fields. From there every source follows the same path: normalise into the common filing model, replace amended notices, convert the amount, pass the quality checks, write.

Adding a market means writing an adapter and its fixture tests. The downstream rules (currency, deduplication, checks) apply to it without a change.

A row that fails a check is rejected alone and the batch continues. A source that fails run after run trips a circuit breaker: the scheduler skips it until someone re-enables it, and the other sources are not affected.

[`examples/ingestion`](../examples/ingestion) is a small version of this path. Its batch-level gate, which holds a batch when too many rows fail, illustrates the same idea with a simpler rule.

## Read path

Public pages are static. Each page is prerendered per locale and revalidated on a timer, and a new filing revalidates the pages of the company and insider it concerns by cache tag. A deploy warms the main pages before the switch.

Listings and rankings would need an aggregate over millions of rows. Scheduled jobs compute those aggregates and store each one as a snapshot row with its generation time. The page reads that row. A missing or stale snapshot renders the empty state and the render is not cached as a success, so a failed job cannot freeze an empty list into the cache.

Account pages and the API are rendered per request and are never cached by a shared cache.

## Edge

The CDN applies a cache policy chosen by route family. The table lives in the codebase next to its tests, and the application sets the header. [`examples/cdn-cache`](../examples/cdn-cache) shows the shape of that table.

## Figures on the site

A figure shown on a page is read from one file or one query. Pages, API descriptions and emails import it. A lint in CI looks for metrics written as literals.
