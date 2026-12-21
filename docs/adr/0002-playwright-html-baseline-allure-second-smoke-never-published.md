# Playwright HTML report as baseline, Allure 3 as a second reporter, `smoke` never published

**Context.** The project needs reports a reader can open from the README. The built-in Playwright HTML report costs nothing and embeds traces. Allure is a widely used QA reporting tool with a suite and step dashboard, but it adds a package and a generator. Reports and traces may be published publicly, and traces record request bodies. The `smoke` project logs in to the public demo with a real (throwaway-email) account, so its credentials could leak through a published trace.

**Decision.**
- The Playwright HTML report is the baseline and ships first. Allure 3 is added afterwards as a second reporter, so a failure in Allure never blocks the HTML report. Local console output uses `list`, CI adds `github`.
- Allure 3 is chosen because one runtime (Node) is simpler than Allure 2, which needs Java. Its stable status is unverified; a spike at implementation time verifies it. Falling back to Allure 2 changes only the generator, because `allure-playwright` works with both.
- Reports are published to GitHub Pages from `main` only, under `/playwright/` and `/allure/`, and overwritten on each run. There is no run history or trend in v1.
- Only the self-hosted projects (`ui`, `api`, `hybrid`) are published; they use throwaway users. The `smoke` project runs with trace off and video off (screenshot only-on-failure), and its artifacts are never published.

**Consequences.**
- Two reporters to maintain, and two reports assembled into one Pages deploy.
- Pages shows the current `main` run only; trends are out of scope for v1.
- The smoke project is harder to debug from artifacts, because it has no trace or video.
- Switching to Allure 2 later costs a Java setup step in CI.

**Amended 2026-12-20 (CI/CD).**
- `smoke` artifacts do not exist: the smoke job uploads nothing and uses only the `list` and `github` reporters, not just "never published". Secret masking covers only job logs, and in a public repo workflow artifacts are downloadable, so a failing test's call log could expose the smoke password.
- The stress run is the one explicit exception to the CI trace policy: with `--retries=0` `on-first-retry` never records, so it passes `--trace retain-on-failure`.

**Amended 2026-12-21 (Allure spike).**
- The spike verified Allure 3 (`allure` 3.34.1 with `allure-playwright` 3.16.0, Node >=22.18, no Java): a real Playwright run produced a full report. Allure 3 stays; the Allure 2 fallback is not needed.
