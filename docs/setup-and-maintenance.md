# Setup and maintenance

## Set up the repository

Do these once for a new copy of the repository, in this order:

1. **Pages source:** in Settings, Pages, set the source to "GitHub Actions". Without it the `deploy` job fails.
2. **Secret protection:** turn on secret scanning and push protection.
3. **Smoke secrets:** register one dedicated account on the public demo with a throwaway email and a password used nowhere else. Add them as the repository secrets `SMOKE_USER_EMAIL` and `SMOKE_USER_PASSWORD`. Enter them only there, never in a file, issue or log. Without them the smoke login test is skipped and the job says so.
4. **First green run:** push to `main` and wait until the CI run is green and both reports are published.
5. **Branch protection, only after that run:** add a ruleset for `main` that requires a pull request and the `static` and `critical` checks, and blocks force pushes and deletion. GitHub Actions must have reported the two checks once before they can be required reliably; a required check that never reports blocks every merge. The [admin bypass rule](ci-and-reports.md#admin-bypass) covers that case.

CI needs no other secret: each job that starts the stack generates its own signing key.

## Start and stop the stack

- `npm run stack:up` creates the signing key in the git-ignored `.env` if needed, then builds and starts the API (port 8080) and the frontend (port 4200) and waits until both are healthy. The first build takes minutes.
- `npm run stack:down` stops the stack and removes its volumes, so the next start has an empty database.

## Changing API_URL

`API_URL` is baked into the frontend image when it is built. Changing it requires a rebuild: run `npm run stack:up` again after changing it (the build step picks up the new value).

If its host is not `localhost`, `127.0.0.1` or `[::1]`, also export the same `API_URL` when you run the tests. Playwright does not read `.env`, and the `ui` and `hybrid` browsers reach only loopback and the hosts of `BASE_URL` and `API_URL`.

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

## Runner label

All jobs run on `ubuntu-24.04`. Dependabot does not update runner labels, so bump the label by hand in every job of `.github/workflows/ci.yml` and `.github/workflows/stress.yml`. Before merging, dispatch the CI workflow on the branch: a pull request runs only `static` and `critical`.

## Quarantine and stress runs

- **Quarantine a test:** a test that is a candidate in 2 weekly stress runs within 28 days (see the stress job summary) gets the `@quarantine` tag in its test options, for example `{ tag: '@quarantine' }`, next to a comment with the owner issue link. It is never `@critical` (remove that tag in the same change and pick another critical test if needed), and never `test.skip` or `test.fixme`. Open an issue with the `quarantine` label naming an owner; the test is fixed or deleted within 14 days.
- **Release a test:** fix the cause, remove the `@quarantine` tag and the comment, run the test at least 20 times locally with `npx playwright test <file> --repeat-each 20 --retries 0`, then close the owner issue in the same pull request.
- `npm run test:quarantine` runs only quarantined tests. `npm test` and `npm run test:gate` exclude them. The `quarantine` job in `ci.yml` runs them on pushes to `main` with its own stack and artifact (`quarantine-playwright-report`, never published). It is non-blocking, always warns and writes a job summary, and zero quarantined tests is a normal green state.
- **Stress run:** `stress.yml` runs every Monday at 03:17 UTC and on manual dispatch (Actions tab, Stress, Run workflow) with `repeat_each` (default 5) and `workers` (default 2), both positive integers. It runs `ui` and `hybrid` (not `api`: those tests drive no browser, and a flaky one still shows up as a pass-on-retry warning in the regression run) with zero retries and keeps traces of failures (artifact `stress-raw-results`). Tests that failed at least once are listed with their counts in the job summary. The job turns red only if the stack does not start, the report is missing or has errors, or no test ran. Candidates alone leave it green. It is not a required check and has no `pull_request` trigger, so it never runs on pull requests or forks. Scheduled runs happen only on the default branch.
- **Scheduled workflows go quiet:** GitHub disables scheduled workflows in a public repository after 60 days without repository activity. The stress workflow then stops running without any error. Fix: push any commit, or re-enable the workflow in the Actions tab.

## CI values

Measured on 2026-12-22 with the finished coverage suite: 197 tests (54 `ui`, 101 `api`, 42 `hybrid`) at commit `c79e6b9`, on `main` and on a branch with the same code, plus the job times of all 91 CI runs on record. Each number names its source run. If the suite grows, re-measure with the method in the description of pull request #51 instead of trusting these numbers. Runs are `<repository URL>/actions/runs/<id>`.

- **Workers: 2.** Stress runs (`ui` and `hybrid`, 96 tests, `repeat_each` 5, so 480 per run; Playwright wall time): 1 worker 299 s (run 51120805795); 2 workers 182 s (51120827298), 185 s (51120754345) and 267 s (51123830752), average 211 s; 4 workers 175 s (51121927524), 216 s (51120779107) and 248 s (51121943898), average 213 s. One worker is clearly slower. Between 2 and 4 there is no measurable gain, and single tests take longer with 4: the test durations of a run add up to 651 to 930 s, against 349 to 513 s with 2. So 2 stays. No run logged "database is locked". One test failed once, in a 4-worker run (51121927524, see "Known flaky test" below). `api` tests are not part of the stress runs, so they were not compared at 4 workers.
- **Job `timeout-minutes`:** about 3 times the slowest successful run, rounded up to 5 minutes. `static` 5 (slowest 28 s, run 50905534884), `pages` 5 and `deploy` 5 (47 s together, run 51151391356, measured when they were one job; 37 s of it was the deployment), `smoke` 10 (84 s, run 51120848192; kept at 10 because it depends on the public demo's latency). `critical` 20 (328 s, run 51120885794). `regression` (170 s, run 50903446617) and `quarantine` (105 s, run 51120885794) also use 20, because they share the two setup steps that can be slow: the stack on a cold image cache (263 s, run 50781054899; usually about 26 s) and the browser install on a slow package mirror (294 s, run 51120827298; usually about 25 s). `stress` 30 (521 s, run 51120827298): both slow setup steps plus the 18 minute stress global timeout do not fit in 20 minutes. The 20 minute jobs have one accepted limit: both slow setup steps (557 s together) and a test run that hangs until the 10 minute `globalTimeout` add up to 1157 s, which leaves too little time for the report uploads. No run on record had even both slow steps together, and with both of them a normal 66 s regression run still ends after about 11 minutes.
- **Playwright `globalTimeout`:** 10 minutes in CI for every run except the stress run (see below), about 9 times the slowest regression run. With 197 tests the regression run took 53 s (run 50905534884), 55 s (51120848192), 61 s (51120859809) and 66 s (51120885794); with 64 tests it took 20 s (run 50852438531).
- **Test timeouts** (test 30 s, expect 5 s, action 10 s, navigation 15 s) are unchanged: the slowest passing test took 5.8 s in a regression run of 197 tests (51120859809) and 5.0 s in a stress run (51121943898, 4 workers). Expect and action durations are not reported by Playwright, so those two were not measured.
- **Stress dispatches:** the `test:stress` script uses an 18 minute global timeout (`--global-timeout=1080000`, below the 30 minute job timeout); the config stays at 10 minutes for the other runs. With 2 workers one repeat of the 96 tests takes 36 to 53 s (runs 51120827298 and 51123830752), so 18 minutes fits about 20 repeats. A larger `repeat_each` or a much bigger suite needs a re-check first.
- **Sharding:** not needed. The regression job takes at most 170 s (run 50903446617, 183 tests) and took 145 to 163 s with 197 tests (runs 51120885794 and 51120859809), far below the 10 minute threshold.

### Critical gate time budget

The `critical` job has a budget of **3 minutes**. Of 88 successful runs, 85 took 61 to 118 s (slowest run 50901685119). The other three had one slow setup step: a cold image cache (218 s, run 50782756477, and 317 s, run 50781054899) and a slow package mirror during the browser install (328 s, run 51120885794, of which 274 s were the install). The 5 gate tests themselves took 3.2 to 6.9 s.

When a run exceeds the budget:

1. Open the job and compare step times. If "Run ./.github/actions/stack" is the long step, it was a cache miss; if "Run npx playwright install" is, it was a slow package mirror. In both cases re-run the job once. A single occurrence needs no change.
2. If two runs in a row exceed the budget, or `test:gate` itself takes more than 30 s, find the cause (a slow test, a slow stack start) and fix it. Do not raise the budget or the 20 minute timeout without a new measurement recorded in the pull request.
3. Never add tests to the critical path to "use" the time: the gate stays at the 5 critical tests.

The critical-path test "an article seeded through the API appears on page 1 of the global feed" never reported as flaky in the 91 CI runs on record (checked in the job logs for the `flaky` summary line and the flaky post-step warning). No scoping by author is needed yet.

### Known flaky test

No flaky test is open. "an unknown article slug shows a blank page and no error" (`tests/ui/articles.spec.ts`) was flaky until issue #89:

- **Symptom:** a 10 s `waitForResponse` timeout. It failed its first attempt and passed on retry in 3 regression runs (50898431808, 50902212115 and 51120848192), and failed once in a stress run (51121927524, 4 workers, no retries).
- **Cause:** the test, not the app. The article page requests the article and its comments in parallel. For an unknown slug both answer 404, and on the first 404 the app cancels the other request if it is still running. The test waited for the article's response only. When the comments answered first, the article request ended as `net::ERR_ABORTED`, which has no response event, so the wait could only time out. The trace of run 51121927524 shows this order. A user sees the same blank page in both orders (known bug K3 in the [coverage matrix](coverage-matrix.md)).
- **Fix:** the test waits for whichever of the two requests answers first, still expects a 404, and checks the page as before.
- **Same pattern elsewhere:** three other tests use `waitForResponse` (one in `editor.spec.ts`, two in `profile.spec.ts`). None has this problem: the profile requests have no parallel request that can cancel them, and the editor's parallel request (the current user) succeeds for the signed-in test user.

**Slow external hosts (fixed in issue #91):** the app's `index.html` loads icons from `code.ionicframework.com` and fonts from `fonts.gstatic.com`, and a slow answer from them holds back the page's `load` event. UI and hybrid tests then failed with a 15 s `page.goto` timeout, or with a `waitForResponse` timeout when the app started late (19 of 600 local repeats).

- **Fix:** in the `ui` and `hybrid` projects the browser resolves only loopback and the hosts of `BASE_URL` and `API_URL` (`--host-resolver-rules` in `playwright.config.ts`); a request to any other host fails at once. The `smoke` project is unchanged. `tests/ui/external-hosts.spec.ts` fails if the block stops working, for example behind a system proxy, which resolves names itself.
- **Not with `context.route`:** while routing is on, Playwright answers CORS preflights itself, so the UI tests would no longer check the API's own CORS answers.
- **Icons:** the comment delete icon and the tag remove icon get their size from the blocked stylesheet, and four tests check or click them. The `stubIconFont` fixture option gives every `ion-` icon a size instead. No test depends on the real glyphs or fonts. Screenshots and traces show placeholder icons and fallback fonts.
- **Proof:** with both hosts replaced by a local server that never answers, 96 of 96 tests failed before the fix, and 291 of 291 passed after it (97 tests, 3 repeats) without one connection to that server.

When a test waits for a response, check that the app cannot cancel that request: a parallel request that fails first cancels the others.

The only other flaky report on record came from a deliberate evidence test (`zz-temporary-evidence.spec.ts`, run 50784606002).
