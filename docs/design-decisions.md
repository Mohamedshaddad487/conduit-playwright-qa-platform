# Design decisions

A one-page digest of the choices that shape this repository. The first three have a full decision record (ADR) with context and consequences. Terms are defined in the [glossary](../GLOSSARY.md).

## Recorded decisions

| Decision | Why | Cost | Record |
| --- | --- | --- | --- |
| Tests receive fixtures that wrap thin page objects and API clients. Page objects hold locators and actions; assertions stay in the tests. | A locator change is fixed in one place, and each spec still shows what it checks. | More files than plain helper functions, and specs cannot be compared directly with the official RealWorld ones. | [ADR 0001](adr/0001-fixtures-with-thin-page-objects.md) |
| The Playwright HTML report is the baseline and Allure 3 is a second reporter. Smoke produces no artifacts. | An Allure failure never blocks the main report, and the demo account's password cannot leak through a downloadable file. | Two reporters to maintain, no run history, and smoke failures are harder to debug. | [ADR 0002](adr/0002-playwright-html-baseline-allure-second-smoke-never-published.md) |
| The stack is built from pinned upstream commits with one small, guarded patch each. | Builds are reproducible without a fork, and they fail loudly if upstream moves a patched line. | Our Dockerfiles can drift from upstream, and the API patch suppresses a real advisory (`NU1903`), acceptable only for a test fixture that is never deployed. | [ADR 0003](adr/0003-self-hosted-stack-from-pinned-upstream-commits-with-guarded-patches.md) |

## Other choices

- **Test at the cheapest level that can verify the behaviour.** Rules the API enforces are API tests. UI tests cover what is displayed, navigation and forms. Hybrid tests use the API for state and the browser for the behaviour under test. The [coverage matrix](coverage-matrix.md) applies this row by row.
- **Unique data instead of cleanup.** Each test registers its own users and uses unique names. The API cannot delete users, so the database is reset by removing its volume, not by the tests.
- **Sign in by token.** Signed-in UI tests store a token before the page loads. Tests about registering, signing in and logging out, or signing in again after a change, use the real forms, because the stored token is put back on every page load.
- **Pull requests run a small gate.** Five critical tests keep feedback fast; the price is that a regression can surface after the merge. See [CI and reports](ci-and-reports.md#when-main-fails).
- **Flaky tests stay visible.** CI retries once and warns about a pass on retry. Repeat offenders are quarantined with an owner and a deadline, never skipped. See [Quarantine and stress runs](setup-and-maintenance.md#quarantine-and-stress-runs).
- **Known app bugs are pinned, not hidden.** Where a test covers a known bug, it asserts today's behaviour and names the bug, so it fails when the app is fixed. See [Known app bugs and quirks](coverage-matrix.md#known-app-bugs-and-quirks).
- **External hosts are blocked in UI and hybrid tests.** A slow icon or font host once caused timeouts. The tests no longer depend on those hosts, and in return they do not check the real icons and fonts.
- **Dependencies update monthly; upstream pins move by hand.** See [Dependency updates](setup-and-maintenance.md#dependency-updates).
