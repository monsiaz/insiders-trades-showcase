# SEO engineering

The site generates most of its pages from data: one per company, one per insider. A wrong rule is wrong on all of them at once, so the rules are code with tests.

## One rule for indexability

For each page type, a single function decides whether a page may be indexed. The robots meta tag calls it and the sitemap generation calls it, so a page cannot be listed in a sitemap and marked `noindex`.

[`examples/indexability`](../examples/indexability) is a small version with a toy rule: it refuses a page that is not published, a page whose canonical points elsewhere, and a page with no filing. A test walks a set of pages and checks that a page is in the sitemap exactly when its meta tag says `index`.

## Sitemaps fail closed

The sitemap index points to one sitemap per family of pages. Each one reads the database when it is generated. If that read fails or returns nothing, the route answers 503 with `Retry-After` and `Cache-Control: no-store`.

The alternative is an empty `urlset` with status 200. A crawler reads it as "these pages no longer exist", and a CDN caches it for the next hour. With a 503, the crawler keeps its last good copy and returns later.

[`examples/sitemap-route`](../examples/sitemap-route) is a small version.

## Locales and URLs

English has no prefix and French lives under `/fr/`. Every page URL ends with a slash. The proxy maps the public URL to a localised route, so each locale is prerendered as its own static document and the browser URL does not change.

## Checks

- Copy lints in CI on user-facing text: punctuation, brand spelling, no decorative characters.
- Budgets on first-load JavaScript and CSS per route. The deploy build runs them and does not go live on a failure.
- Scripts that crawl internal links and report broken links and links that go through a redirect.
