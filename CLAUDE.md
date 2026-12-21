## Project

A Playwright and TypeScript QA platform that tests the RealWorld (Conduit) demo app. Vocabulary is in `GLOSSARY.md`; decisions are in `docs/adr/`.

## Rules

- This repo is public. Never commit secrets, `Jwt__SigningKey`, real passwords, absolute local paths, personal or employer information, or the git-ignored folders `.claude/`, `.agents/` and `.scratch/`.
- Commit with the GitHub noreply email already set in this repo's git config. Never change git config globally.
- Never force-push. One ticket per branch and per small pull request; run `git pull --rebase` before pushing.
- Run `/setup-matt-pocock-skills`, `/to-spec`, `/to-tickets`, `/implement` and `/implement-spec` only when the user types them.
- Do not publish, post or announce anything outside this repository (social media, other repositories). Comments, issues and pull requests in this repository that a ticket asks for are fine.

## Agent skills

### Issue tracker

Issues live in GitHub Issues for this repo (via the `gh` CLI). See `docs/agents/issue-tracker.md`.

### Domain docs

Single-context: one `GLOSSARY.md` and `docs/adr/` at the repo root. See `docs/agents/domain.md`.

## Commands

- `npm ci`: install dependencies from the lockfile (Node version in `.nvmrc`).
- `npm run typecheck`: TypeScript strict check, no emit.
- `npm run lint`: ESLint (flat config; bans fixed sleeps, network-idle waits and forced actions).
- `npm run format:check`: Prettier check. `npm run format` rewrites files.
- `npm test`: default run of the `ui`, `api` and `hybrid` projects, excluding `@quarantine`. The `smoke` project is opt-in (see `npm run test:smoke`).
- `npm run test:smoke`: the `smoke` project against the public demo, read-only, with only the `list` and `github` reporters. The login test skips unless `SMOKE_USER_EMAIL` and `SMOKE_USER_PASSWORD` are both set and non-empty.
- `npm run test:gate`: the gate selection over `ui`, `api` and `hybrid`: `@critical`, excluding `@quarantine`.
- `npm run test:quarantine`: only `@quarantine` tests over `ui`, `api` and `hybrid`; passes when none exist. A quarantined test is never `@critical` and is never skipped or `fixme`d.
- `npm run test:stress -- --repeat-each 5 --workers 2`: `ui` and `hybrid` without `@quarantine`, zero retries, `--trace=retain-on-failure`. The weekly `stress.yml` workflow runs it.
- `npm run test:scripts`: Node built-in tests (`node --test`, no extra dependency) for the scripts in `scripts/`.
- `npm run stack:up`: ensure `Jwt__SigningKey` in the git-ignored `.env`, then `docker compose up -d --build --wait` (API on port 8080; the first build takes minutes).
- `npm run stack:down`: ensure the key, then `docker compose down -v`; the next `stack:up` starts with an empty database.

## Layout

Tests live in `tests/{ui,api,hybrid,smoke}`; support code lives in `src/{pages,clients,fixtures,data,types}`.

- `scripts/` holds helper scripts only, never tests.
- Spec files are named by feature (for example `articles.spec.ts`) inside the layer folder.
- Page objects go in `src/pages`, one class per page or component.
- Every spec imports `test` and `expect` from the fixtures module.
- UI specs that need a signed-in user request `authenticatedPage` together with the page-object fixtures (they share the same page); register, login and logout tests request `unauthenticatedPage` instead. Forgetting `authenticatedPage` makes the app redirect to login.
- Use `unauthenticatedPage` when being signed out is the point of the test (register, login, logout, protected routes, the signed-out comment box) and plain `page` for public pages where authentication is not the subject (feeds, tags).
