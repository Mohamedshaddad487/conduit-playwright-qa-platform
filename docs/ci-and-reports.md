# CI and reports

Two workflows: [ci.yml](../.github/workflows/ci.yml) runs on pull requests, pushes to `main` and manual dispatch; [stress.yml](../.github/workflows/stress.yml) runs weekly and on manual dispatch.

## Jobs

| Job | Runs on | What it does | If its tests or checks fail |
| --- | --- | --- | --- |
| `static` | every CI run | Typecheck, lint, format check and script tests | Blocks the merge; every other job in the workflow is skipped |
| `critical` | every CI run | The five `@critical` tests on a fresh stack | Blocks the merge |
| `regression` | `main` and manual runs | All `ui`, `api` and `hybrid` tests except quarantined ones | The run turns red; see [When main fails](#when-main-fails) |
| `pages` | pushes to `main` | Builds the report site from both reports and uploads it, also when regression tests failed | The run turns red and nothing is published |
| `deploy` | pushes to `main`, after `pages` | Publishes the uploaded site to GitHub Pages | The run turns red; see [When the deployment fails](#when-the-deployment-fails) |
| `smoke` | `main` and manual runs | Three read-only tests against the public demo | Warning only |
| `quarantine` | `main` only | Quarantined tests on their own stack | Warning only |
| `stress` | weekly and manual runs | Repeats `ui` and `hybrid` with no retries | Lists quarantine candidates; red only if the run itself is broken |

`static` and `critical` are the required checks, so their job names must not change. The warning-only jobs always leave a warning and a job summary, even when they pass.

## Why pull requests run only the gate

The gate gives a fast answer on whether the app's critical path still works. The full regression needs more time and runs after the merge. The accepted cost is that a change can pass its pull request and still break a regression test on `main`.

To run the regression before merging, for example for a Playwright update, dispatch the CI workflow on the branch (Actions tab, CI, Run workflow). A dispatched run never publishes reports.

## When main fails

1. Open the failed run in the Actions tab and find the cause from its logs and artifacts. The published [report](https://mohamedshaddad487.github.io/conduit-playwright-qa-platform/) can be older: nothing is published when `static` fails or when `regression` stops before it has a report. Its root page names the commit it belongs to.
2. **Fix forward:** open a pull request with the fix.
3. **Revert** the change that caused it if it is not fixed the same day.

Do not quarantine a test to turn `main` green. Quarantine is for flaky tests and has [its own rules](setup-and-maintenance.md#quarantine-and-stress-runs).

## When the deployment fails

If `deploy` reports `No artifacts named "github-pages"` although `pages` passed, GitHub's artifact list was not up to date yet ([actions/deploy-pages#451](https://github.com/actions/deploy-pages/issues/451)). The separate job makes this less likely but cannot rule it out. The previous reports stay online.

Re-run only the `deploy` job (the re-run icon next to the job), within a day, because the `github-pages` artifact is kept for 1 day. Do not re-run `pages` or the whole workflow: that uploads a second `github-pages` artifact to the same run, and `deploy` then fails with `Multiple artifacts named "github-pages"`. "Re-run failed jobs" has the same effect if `regression` failed too, because `pages` runs again after it. If a run already has two artifacts, the next push to `main` publishes again.

## What the badge means

The README badge shows the latest CI run for a push to `main`. Green means `static`, `critical`, `regression`, `pages` and `deploy` passed. It does not mean that the smoke or quarantined tests passed, or that no test needed a retry: those appear as warnings in the run.

## Admin bypass

Bypassing the required checks is allowed only in a deadlock: a required check that can never report, for example after a job was renamed. It is never a way past a red check. No tool enforces this, only discipline. On 2026-12-22 the `main` ruleset had no bypass actor, so an admin would have to edit the ruleset first and restore it afterwards.

## Reports and artifacts

Pushes to `main` publish both reports to GitHub Pages, linked from one [root page](https://mohamedshaddad487.github.io/conduit-playwright-qa-platform/). Each deployment replaces the last, so there is no history. If Allure generation fails, a placeholder page takes its place and the Playwright report is still published.

Artifacts are on the workflow run page and are kept for 14 days.

| Job | Artifacts |
| --- | --- |
| `critical` | `playwright-report`; this is the only report for a pull request, and it is never published |
| `regression` | `regression-playwright-report`, `regression-allure-report`, `regression-allure-results`, `regression-raw-results` |
| `quarantine` | `quarantine-playwright-report` |
| `stress` | `stress-playwright-report`, `stress-raw-results` |
| `smoke` | None, by design: workflow artifacts in a public repository can be downloaded, and a failing test's log could expose the demo account's password ([ADR 0002](adr/0002-playwright-html-baseline-allure-second-smoke-never-published.md)) |

In CI, traces are recorded on the first retry only. The stress run has no retries, so it keeps the traces of failed tests instead.
