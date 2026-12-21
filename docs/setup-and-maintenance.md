# Setup and maintenance

## Start and stop the stack

- `npm run stack:up` creates the signing key in the git-ignored `.env` if needed, then builds and starts the API (port 8080) and the frontend (port 4200) and waits until both are healthy. The first build takes minutes.
- `npm run stack:down` stops the stack and removes its volumes, so the next start has an empty database.

## Changing API_URL

`API_URL` is baked into the frontend image when it is built. Changing it requires a rebuild: run `npm run stack:up` again after changing it (the build step picks up the new value).

## Moving an upstream pin

A pin is the commit `ARG` in `docker/api/Dockerfile` (`API_COMMIT`) or `docker/frontend/Dockerfile` (`FRONTEND_COMMIT`). When you move one:

- [ ] Re-run the check that pin needs (the Hurl spec suite for the API; the four auth-fixture assumptions in issue #6 and the patch anchor for the frontend).
- [ ] Update `THIRD_PARTY_NOTICES.md`: the pinned commit and the license text, copied from the `LICENSE` file at the new commit, not from the default branch.
- [ ] For a frontend pin, also update the `realworld` submodule entry to the submodule commit recorded at the new frontend commit.
- [ ] Check that the repository URLs in both Dockerfiles and in `THIRD_PARTY_NOTICES.md` are still the current `realworld-apps` locations (the API moved there from its original owner).

## Dependency updates

Dependabot (`.github/dependabot.yml`) opens one grouped pull request per ecosystem each month for minor and patch updates, labelled `dependencies`, with at most 3 open per ecosystem. It covers GitHub Actions, npm and the Docker base images. It does not cover NuGet, and it never touches the upstream API and frontend commit pins.

- **Security updates** are immediate and separate from the monthly version updates. Review and merge them as soon as they arrive.
- **Upstream pins** move only through the "Moving an upstream pin" checklist above, never through Dependabot.
- **Playwright bumps** (`@playwright/test`, `allure-playwright`) need a regression run before merging.
- **Major bumps** come as separate individual pull requests and are reviewed by hand. The `node` and `dotnet` (`sdk`, `aspnet`) Docker images and the `@types/node` npm package ignore major updates: we stay on Node 24 LTS (`.nvmrc`), and the .NET major is tied to the upstream API target framework. The `typescript` npm package also ignores major updates until typescript-eslint's peer range allows TypeScript 7 (`npm ci` fails with ERESOLVE otherwise); remove that ignore then. Majors of bun and nginx are allowed.
- **Every Dependabot PR** needs the `static` and `critical` checks green before merging.

## Quarantine and stress runs

- **Quarantine a test:** a test that is a candidate in 2 weekly stress runs within 28 days (see the stress job summary) gets the `@quarantine` tag in its test options, for example `{ tag: '@quarantine' }`, next to a comment with the owner issue link. It is never `@critical` (remove that tag in the same change and pick another critical test if needed), and never `test.skip` or `test.fixme`. Open an issue with the `quarantine` label naming an owner; the test is fixed or deleted within 14 days.
- **Release a test:** fix the cause, remove the `@quarantine` tag and the comment, run the test at least 20 times locally with `npx playwright test <file> --repeat-each 20 --retries 0`, then close the owner issue in the same pull request.
- `npm run test:quarantine` runs only quarantined tests. `npm test` and `npm run test:gate` exclude them. The `quarantine` job in `ci.yml` runs them on pushes to `main` with its own stack and artifact (`quarantine-playwright-report`, never published). It is non-blocking, always warns and writes a job summary, and zero quarantined tests is a normal green state.
- **Stress run:** `stress.yml` runs every Monday at 03:17 UTC and on manual dispatch (Actions tab, Stress, Run workflow) with `repeat_each` (default 5) and `workers` (default 2), both positive integers. It runs `ui` and `hybrid` (not `api`: those tests drive no browser, and a flaky one still shows up as a pass-on-retry warning in the regression run) with zero retries and keeps traces of failures (artifact `stress-raw-results`). Tests that failed at least once are listed with their counts in the job summary. The job turns red only if the stack does not start, the report is missing or has errors, or no test ran. Candidates alone leave it green. It is not a required check and has no `pull_request` trigger, so it never runs on pull requests or forks. Scheduled runs happen only on the default branch.
- **Scheduled workflows go quiet:** GitHub disables scheduled workflows in a public repository after 60 days without repository activity. The stress workflow then stops running without any error. Fix: push any commit, or re-enable the workflow in the Actions tab.

## CI values

Measured on 2026-12-21 from real runs on `main`. Each number names its source run; the suite will grow, so re-measure with the method in the description of pull request #51 instead of trusting these numbers later. Runs are `<repository URL>/actions/runs/<id>`.

- **Workers: 2.** Stress runs (`ui` and `hybrid`, 135 tests, `repeat_each` 5, no failures and no "database is locked" in any): 1 worker 1.6 min (run 50856114053), 2 workers 1.3 min (50857200443) and 1.2 min (50853856614), 4 workers 1.1 min (50856702779). The gap between 2 and 4 is within run-to-run noise, and the suite is about to gain many tests that write to the database, so 2 stays: less database contention and CPU left to the stack. Re-measure the worker count when the coverage work is finished.
- **Job `timeout-minutes`:** about 3 times the slowest successful run, rounded up to 5 minutes. `static` 5 (slowest 26 s), `smoke` 10 (68 s, kept at 10 because it depends on the public demo's latency), `pages` 5 (17 s). Jobs that build the stack (`critical`, `regression`, `quarantine`, `stress`) 20 (the slowest `regression` job took 117 s, but it shares the stack step that took 263 s cold): a cold image cache made `critical` take 317 s (run 50781054899, its stack step alone 263 s), and a warm run takes about 41 s for that step (run 50842228086).
- **Playwright `globalTimeout`:** 10 minutes in CI for every run except the stress run (see below), about 6 times the slowest Playwright run measured (94 s with 1 worker, run 50856114053; regression 20 s, run 50852438531).
- **Test timeouts** (test 30 s, expect 5 s, action 10 s, navigation 15 s) are unchanged: the slowest single test took 3.5 s (stress run 50856702779, 4 workers) and 2.3 s in the regression run (50852438531). Expect and action durations are not reported by Playwright, so those two were not measured.
- **Stress dispatches:** the `test:stress` script uses an 18 minute global timeout (`--global-timeout=1080000`, below the 20 minute job timeout); the config stays at 10 minutes for the other runs. 18 minutes fits about 70 repeats of the current 27 tests at 0.25 min per repeat; a much larger `repeat_each` or a much bigger suite needs a re-check first.
- **Sharding:** not needed. The regression job takes at most 117 s (run 50852438531, 64 tests), far below the 10 minute threshold.

### Critical gate time budget

The `critical` job has a budget of **3 minutes**. Of 46 successful runs, 44 took 61 to 107 s (slowest warm run 107 s, runs 50842228086 and 50795838338); the other two were cold image caches (218 s, run 50782756477, and 317 s, run 50781054899). The `test:gate` step itself took 3.3 to 5.6 s.

When a run exceeds the budget:

1. Open the job and compare step times. If "Run ./.github/actions/stack" is the long step, it was a cache miss: re-run the job once. A single cache miss needs no change.
2. If two runs in a row exceed the budget, or `test:gate` itself takes more than 30 s, find the cause (a slow test, a slow stack start) and fix it. Do not raise the budget or the 20 minute timeout without a new measurement recorded in the pull request.
3. Never add tests to the critical path to "use" the time: the gate stays at the 5 critical tests.

The critical-path test "an article seeded through the API appears on page 1 of the global feed" never reported as flaky in the 49 CI runs on record (checked in the job logs for the `flaky` summary line and the flaky post-step warning). The only flaky report in that history came from a deliberate evidence test (`zz-temporary-evidence.spec.ts`, run 50784606002). No scoping by author is needed yet.
