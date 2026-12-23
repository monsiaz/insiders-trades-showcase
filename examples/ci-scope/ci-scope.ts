export const TRIGGERS = ["pull_request", "push_main", "nightly"] as const;
export type Trigger = (typeof TRIGGERS)[number];

export type Gate =
  | "copy-lint"
  | "lint"
  | "typecheck"
  | "related-tests"
  | "full-tests"
  | "migration-check"
  | "build"
  | "bundle-budget";

const PROSE = /(^docs\/|\.md$)/;
const INVALIDATES_TEST_SELECTION = /^(package(-lock)?\.json|vitest\.config\.ts|tsconfig\.json)$/;
const MIGRATION = /^prisma\/migrations\//;

function pullRequestGates(changedFiles: string[]): Gate[] {
  if (changedFiles.every((file) => PROSE.test(file))) return ["copy-lint"];

  const gates: Gate[] = ["copy-lint", "lint", "typecheck"];
  gates.push(changedFiles.some((file) => INVALIDATES_TEST_SELECTION.test(file)) ? "full-tests" : "related-tests");
  if (changedFiles.some((file) => MIGRATION.test(file))) gates.push("migration-check");
  return gates;
}

/**
 * The runners are our own machines, so every gate costs CPU the site also needs.
 * A pull request pays for what its diff can break; the night pays for everything.
 */
export function gatesFor(trigger: Trigger, changedFiles: string[]): Gate[] {
  switch (trigger) {
    case "pull_request":
      return pullRequestGates(changedFiles);
    case "push_main":
      return ["typecheck"];
    case "nightly":
      return ["copy-lint", "lint", "typecheck", "full-tests", "build", "bundle-budget"];
  }
}
