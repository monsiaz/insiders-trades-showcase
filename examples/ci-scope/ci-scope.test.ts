import { expect, test } from "vitest";

import { gatesFor } from "./ci-scope";

test("a pull request that only touches prose runs the copy lint", () => {
  expect(gatesFor("pull_request", ["README.md", "docs/operations.md"])).toEqual(["copy-lint"]);
});

test("a code change runs the tests related to it", () => {
  expect(gatesFor("pull_request", ["src/lib/fx/convert.ts", "README.md"])).toEqual([
    "copy-lint",
    "lint",
    "typecheck",
    "related-tests",
  ]);
});

test.each(["package-lock.json", "package.json", "vitest.config.ts", "tsconfig.json"])(
  "a change to %s runs the full suite, since any test may be affected",
  (file) => {
    const gates = gatesFor("pull_request", [file]);

    expect(gates).toContain("full-tests");
    expect(gates).not.toContain("related-tests");
  },
);

test("a nested package.json is ordinary code", () => {
  expect(gatesFor("pull_request", ["workers/mail/package.json"])).toContain("related-tests");
});

test("a migration adds the migration check", () => {
  expect(gatesFor("pull_request", ["prisma/migrations/0042_add_index/migration.sql"])).toContain("migration-check");
});

test("a push to main only re-checks types, the pull request ran the rest", () => {
  expect(gatesFor("push_main", ["src/lib/fx/convert.ts"])).toEqual(["typecheck"]);
});

test("the night runs every gate whatever changed, and only the night builds", () => {
  expect(gatesFor("nightly", [])).toEqual(["copy-lint", "lint", "typecheck", "full-tests", "build", "bundle-budget"]);
  expect(gatesFor("pull_request", ["next.config.ts"])).not.toContain("build");
});
