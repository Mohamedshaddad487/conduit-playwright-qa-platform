# Conduit QA Platform

The vocabulary for the portfolio project: a Playwright + TypeScript QA platform that tests the RealWorld (Conduit) demo app. This context covers which Conduit instance is tested and how.

## Language

**Conduit instance**:
A running deployment of the RealWorld app that the tests target, consisting of a frontend and an API.
_Avoid_: Environment, server, app

**Self-hosted instance**:
A **Conduit instance** started locally from Docker, owned by this project and resettable. It is the default test target.
_Avoid_: Local, dev server

**Public demo**:
The hosted **Conduit instance** at demo.realworld.show with its API at api.realworld.show. Shared and not resettable, so it is used only as an optional **Smoke target**.
_Avoid_: Staging, production

**Smoke target**:
A **Conduit instance** used only to confirm the app is reachable and the basic flows work, rather than to run the full suite.
_Avoid_: Sanity target

**Page object**:
A class that represents one page or component of the Conduit frontend and exposes its locators and user actions. It holds no assertions; those stay in the tests.
_Avoid_: Page model, screen class

**API client**:
A class that wraps calls to the Conduit API for one resource (users, articles, comments, and so on), used by API tests and to set up state in hybrid tests.
_Avoid_: Helper, service

**Fixture**:
A Playwright mechanism that builds and hands a test what it needs (a **page object**, an **API client**) and cleans up afterwards. Our tests receive these instead of constructing them.
_Avoid_: Setup, helper

**UI test**:
A test that drives the Conduit frontend in a browser and checks what the user sees.

**API test**:
A test that calls the Conduit API directly, with no browser, and checks responses.

**Hybrid test**:
A test that sets up or verifies state through the API and exercises the UI.

**Test project**:
A named group of tests of one type (UI, API, hybrid, or smoke) with its own target and settings, which can be run on its own.
_Avoid_: Suite, project (alone; it also means this whole repository)

**Smoke test**:
A test in the `smoke` **test project**: a minimal read-only check against the **public demo** (page loads, global feed visible, login works).
_Avoid_: Sanity test

**Critical path**:
A small named subset of the **self-hosted instance** tests (register, login, create article, article in global feed, API health) that is fast enough to run first or on every change. Selected by the `@critical` tag.
_Avoid_: Smoke suite (that name belongs to the public-demo **smoke test** project)

**Test user**:
A Conduit user account created by a test itself with unique credentials, so tests never share an account or collide when run in parallel.
_Avoid_: Fixture user, seed user

**Smoke account**:
The one dedicated, pre-registered account on the **Public demo** that the **Smoke target** tests log in with. It is never created or changed by tests.
_Avoid_: Demo user

**Upstream pin**:
The exact commit of a third-party RealWorld project that a component of the **self-hosted instance** is built from, fixed in one place and moved only deliberately.
_Avoid_: Version, latest

**Flaky test**:
A test that fails and then passes on retry, or fails at least once when the same test is repeated without retries. A pass-on-retry in CI stays green but is reported as a warning.
_Avoid_: Unstable test, intermittent failure

**Quarantine**:
The state of a **flaky test** taken out of the gating runs, through the `@quarantine` tag, while an owner issue tracks its fix. Quarantined tests still run in a separate non-blocking run.
_Avoid_: Skipped test, disabled test

**PR gate**:
The checks a pull request must pass before it can merge: `static` (typecheck and lint) and `critical` (the **critical path** on a fresh stack). The full regression is not part of it and runs after merge on `main`.
_Avoid_: Smoke run, PR suite

**Non-blocking job**:
A CI job (`smoke`, the quarantine run, the stress run) whose failure never fails the workflow or the status badge, and which always reports itself through an explicit warning and a job summary.
_Avoid_: Optional job, allowed failure
