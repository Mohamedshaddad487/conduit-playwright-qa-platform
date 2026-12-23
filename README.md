# Conduit Playwright QA Platform

A layered Playwright and TypeScript test platform for the RealWorld "Conduit" blogging app. It builds the app from pinned source in Docker, tests it through the API and the browser, gates every pull request and publishes its reports.

[![CI](https://github.com/Mohamedshaddad487/conduit-playwright-qa-platform/actions/workflows/ci.yml/badge.svg?branch=main&event=push)](https://github.com/Mohamedshaddad487/conduit-playwright-qa-platform/actions/workflows/ci.yml?query=branch%3Amain+event%3Apush) [![License: MIT](https://img.shields.io/badge/license-MIT-blue.svg)](LICENSE) · [Playwright report](https://mohamedshaddad487.github.io/conduit-playwright-qa-platform/playwright/) · [Allure report](https://mohamedshaddad487.github.io/conduit-playwright-qa-platform/allure/)

**What this shows**

- **Layered test design:** API tests own the rules, UI tests own what the user sees, and hybrid tests set up or verify state through the API while they exercise the UI.
- **One-command reproducible stack:** `npm run stack:up` builds the API and the frontend from exact upstream commits and waits until both are healthy.
- **CI gating:** a pull request merges only when `static` and `critical` are green; the full regression runs on `main` after the merge.
- **Flakiness handling:** a pass on retry is reported as a warning, a weekly stress run looks for flaky tests, and quarantined tests run apart from the gate.

**Evidence:** [CI run 51172375252](https://github.com/Mohamedshaddad487/conduit-playwright-qa-platform/actions/runs/51172375252) on `main`, commit `8e9f3c1`, 2026-12-22. The report links above show the latest published `main` run, which may be newer.

| Run | Tests | Result | Test run time | Whole job |
| --- | ---: | --- | ---: | ---: |
| Regression (`ui` 55, `api` 101, `hybrid` 42) | 198 | 198 passed, 0 flaky | 52.9 s | 2 min 26 s |
| PR gate, `critical` job (5 of the 198) | 5 | 5 passed | 4.8 s | 1 min 31 s |
| Smoke against the public demo | 3 | 3 passed | 5.0 s | 51 s |

The API under test passed all 157 requests of the official RealWorld Hurl spec suite on 2026-12-21, at API commit `0b35992` and spec commit `4248dbe`.

![Terminal recording: npm run stack:up starts the stack, a hybrid test passes, and its Playwright report opens and lists a POST to /api/articles before the browser steps](docs/media/demo.gif)

*Starting the stack, running a hybrid test that seeds an article through the API, and opening its report. Recorded locally on 2026-12-22 (UTC) at commit `0fe4043`, in real time and without cuts; the view switches from the terminal to the browser when the report opens. The Docker cache was warm; the first build takes minutes.*

| Playwright report | Allure report | Actions run |
| --- | --- | --- |
| [![Playwright report listing 198 passed tests](docs/media/playwright-report.png)](docs/media/playwright-report.png) | [![Allure report showing 198 of 198 tests passed](docs/media/allure-report.png)](docs/media/allure-report.png) | [![Actions run with all seven jobs green](docs/media/actions-run.png)](docs/media/actions-run.png) |

*Screenshots of [CI run 51180412938](https://github.com/Mohamedshaddad487/conduit-playwright-qa-platform/actions/runs/51180412938) on `main`, commit `0fe4043`, 2026-12-22 (UTC). In that run, `smoke` and `quarantine` are the non-blocking jobs.*

## Quick start

You need Git, Docker with Compose v2, Node 24 (see [.nvmrc](.nvmrc)) and free ports 4200 and 8080.

```sh
git clone https://github.com/Mohamedshaddad487/conduit-playwright-qa-platform.git
cd conduit-playwright-qa-platform
npm ci
npx playwright install chromium   # on Linux, add --with-deps
npm run stack:up                  # the first build takes minutes
npm test                          # ui, api and hybrid
npx playwright show-report        # press Ctrl+C to stop it
```

When you are done, `npm run stack:down` stops the app and deletes its data.

While the stack is up, the app is at `http://localhost:4200` and the API at `http://localhost:8080`. The API build suppresses a real NuGet advisory (`NU1903`), which is acceptable only because this stack is a local and CI test fixture that is never deployed.

## Architecture

```mermaid
flowchart LR
  subgraph tests[Playwright test projects]
    ui[ui]
    hybrid[hybrid]
    api[api]
    smoke[smoke, opt-in]
  end
  fixtures[Fixtures]
  pages[Page objects]
  clients[API clients]
  subgraph stack[Self-hosted instance, Docker Compose]
    frontend[Angular frontend :4200]
    backend[ASP.NET Core API :8080]
    db[(SQLite volume)]
  end
  demo[Public demo]
  ui & hybrid & api & smoke --> fixtures
  fixtures --> pages & clients
  pages -->|browser| frontend
  clients -->|HTTP| backend
  frontend -->|calls from the browser| backend
  backend --> db
  pages -.->|smoke only, read-only| demo
```

## Test layers and coverage

| Project | Tests | What it checks |
| --- | ---: | --- |
| `api` | 101 | Contract, validation and permission rules, with no browser |
| `ui` | 55 | Forms, navigation and what the user sees |
| `hybrid` | 42 | UI behaviour whose state is set up or verified through the API |
| `smoke` | 3 | The public demo loads, shows articles and accepts a login; read-only |

Every test creates its own users and uniquely named data, so tests run in parallel without sharing accounts. The [coverage matrix](docs/coverage-matrix.md) lists 227 behaviours: 210 are covered and 17 are out of scope, each with a reason. Run one layer with `npx playwright test --project=api`.

## Scope and known gaps

- Chromium on a desktop viewport only: no Firefox, WebKit or mobile layouts.
- No accessibility, performance, load or visual regression tests, and no security testing beyond authentication, permission and basic script-injection checks.
- Behaviour the RealWorld spec leaves open is not asserted (K8 below), and no test asserts the K1 race.
- UI and hybrid browsers block external hosts, so the real icons and fonts are never checked.
- Published reports have no history or trends.

### Known app bugs and quirks

These belong to the app under test, not to this repository. The tests for K2, K3, K4 and K9 assert today's behaviour, so they fail when the app is fixed, which is the signal to update them. The [coverage matrix](docs/coverage-matrix.md#known-app-bugs-and-quirks) has the details.

| ID | Behaviour |
| --- | --- |
| K1 | A slow global feed response can overwrite the list after switching to a tag or to Your Feed. |
| K2 | An unknown path shows only the header and footer; there is no not-found page. |
| K3 | An unknown article or profile shows a blank page with no message. |
| K4 | Editing an unknown article shows an empty form with no error. |
| K5 | A new comment appears on top, but a reload lists comments oldest first. |
| K6 | The duplicate-tag check is case-sensitive, so `a` and `A` become two tags. |
| K7 | The API does not keep the order in which tags were entered. |
| K8 | The API is lenient where the spec is silent, for example about following yourself or a `limit` of 0. |
| K9 | A single article reports `author.following` as false to a reader who follows the author. |

## How CI works

- **Pull requests run only the gate:** `static`, then the five `critical` tests on a fresh stack. This keeps feedback fast, but a regression failure can appear after the merge. It is then fixed forward, or reverted if not fixed the same day.
- **The badge** covers push runs on `main`: green means `static`, `critical`, `regression`, `pages` (builds the report site) and `deploy` (publishes it) passed. Failing smoke or quarantined tests do not turn it red; they leave a warning in the run.
- **Admin bypass** of the required checks is for deadlock cases only (a required check that can never report). Only discipline enforces this. The ruleset currently lists no bypass actor, so an admin would first have to change it.
- **Pull request artifacts:** the gate's Playwright report is the `playwright-report` artifact on the workflow run page, kept for 14 days. It is never published to Pages.
- **Smoke artifacts do not exist:** the job uploads nothing, because a failing test's log could expose the demo account's password.

[CI and reports](docs/ci-and-reports.md) covers every job and artifact.

## Maintenance notes

- Flaky tests are quarantined with the `@quarantine` tag and run separately on `main`; a weekly stress run finds new candidates. Details are in [docs/setup-and-maintenance.md](docs/setup-and-maintenance.md).
- **Quarantine conventions:** a test that fails in 2 weekly stress runs within 28 days gets the tag and a comment linking an issue with a named owner, and is fixed or deleted within 14 days. It is never `@critical` and never skipped.
- GitHub disables scheduled workflows in public repositories after 60 days without repository activity, which stops the weekly stress run. Fix: push any commit, or re-enable the workflow in the Actions tab.
- **Dependabot** opens one grouped pull request a month each for GitHub Actions, npm and the Docker base images (minor and patch). Major updates come separately and are reviewed by hand; security updates are merged as soon as they arrive. Playwright updates need a regression run first. The upstream app commits never move through Dependabot.
- **The runner label** (`ubuntu-24.04`) is bumped by hand in both workflow files, because Dependabot does not update it.

## Documentation

- [Design decisions](docs/design-decisions.md): the main choices and their trade-offs, with links to the decision records
- [CI and reports](docs/ci-and-reports.md): jobs, artifacts, publishing and what to do when `main` fails
- [Setup and maintenance](docs/setup-and-maintenance.md): repository settings, pins, updates, quarantine and measured CI values
- [Coverage matrix](docs/coverage-matrix.md), [glossary](GLOSSARY.md), [contributing](CONTRIBUTING.md) and [security](SECURITY.md)

## Credits

The app under test comes from the [RealWorld project](https://github.com/realworld-apps/realworld). This repository is not affiliated with or endorsed by it. Upstream licenses are in [THIRD_PARTY_NOTICES.md](THIRD_PARTY_NOTICES.md); this repository's own code is under the [MIT license](LICENSE).

**Related work:** this project extends the approach of [QACLOUD-Market-UI-Automation](https://github.com/Mohamedshaddad487/QACLOUD-Market-UI-Automation) and [QA-Playwright-Automation](https://github.com/Mohamedshaddad487/QA-Playwright-Automation) to a self-hosted stack, a CI gate, published reports and flakiness handling.

Planned, built and reviewed by the author together with Claude Code. The reasoning is recorded in the [design decisions](docs/design-decisions.md) and the [decision records](docs/adr/).
