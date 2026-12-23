import { text } from "node:stream/consumers";

import { gatesFor, TRIGGERS } from "./ci-scope";

const trigger = TRIGGERS.find((known) => known === process.argv[2]);
if (!trigger) {
  console.error(`usage: git diff --name-only <base>... | ci-scope <${TRIGGERS.join("|")}>`);
  process.exit(2);
}

const changedFiles = (await text(process.stdin)).split("\n").filter(Boolean);
console.log(gatesFor(trigger, changedFiles).join("\n"));
