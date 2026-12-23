# Operations

## Deploys

The server runs two slots of the application. A deploy builds the new commit, starts it on the idle slot, checks its health, runs a smoke test and warms the main pages. Then the reverse proxy switches to that slot. A rollback switches back.

Pending deploys collapse into one that ships the newest green commit. A deploy and a rollback share a lock and cannot run together.

The running application reports the commit it was built from. A change is called live when that commit matches the head of the main branch and the page it changed answers as expected.

Database migrations are sequential SQL files and go forward only. Undoing one is a new migration.

## Scheduled jobs

Schedules are data in the repository: one file for application routes, one for scripts. The deploy renders them to the crontab of the server, so the schedule in production is the one in the main branch. Workflows in CI have no schedule trigger.

Workers are safe to run again: a second run over the same period writes nothing new. A monitor checks the freshness of each source and the [status page](https://insiders-trades.com/status/) publishes it.

## CI

All workflows run on self-hosted runners. One runner takes the heavy jobs, a second the short ones so they do not wait behind a build, and a third only deploys. The runners are capped in CPU and memory and run at low priority, so the site and the database come first.

Since CI time is taken from the same budget as the site, a script decides what runs:

- a pull request that only touches prose runs the copy lints;
- another pull request runs the linter, an incremental type check and the unit tests related to the changed files, or the full suite when the dependencies or the test setup changed;
- a push to the main branch re-checks types;
- the night runs the full suite, the build and the bundle budgets, and opens an issue when it fails.

[`examples/ci-scope`](../examples/ci-scope) is a small version of that script.

Before a branch is called green, the CI commands run locally on a fresh clone of the commit. The script reads the commands from the workflow file, so it cannot drift from CI.

## Journal and ledger

`JOURNAL.md` gets one line per notable change or decision, added by a script: category, title, proof. The proof is a pull request, a commit or a URL.

`SHIPPED.md` is the ledger of what was asked and what was delivered, with the commit. Whether something is in production is answered from it.
