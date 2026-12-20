## Project

A Playwright and TypeScript QA platform that tests the RealWorld (Conduit) demo app. Vocabulary is in `GLOSSARY.md`; decisions are in `docs/adr/`.

## Rules

- This repo is public. Never commit secrets, `Jwt__SigningKey`, real passwords, absolute local paths, personal or employer information, or the git-ignored folders `.claude/`, `.agents/` and `.scratch/`.
- Commit with the GitHub noreply email already set in this repo's git config. Never change git config globally.
- Never force-push. One ticket per branch and per small pull request; run `git pull --rebase` before pushing.
- Run `/setup-matt-pocock-skills`, `/to-spec`, `/to-tickets`, `/implement` and `/implement-spec` only when the user types them.
- Do not publish, post or announce anything.

## Agent skills

### Issue tracker

Issues live in GitHub Issues for this repo (via the `gh` CLI). See `docs/agents/issue-tracker.md`.

### Domain docs

Single-context: one `GLOSSARY.md` and `docs/adr/` at the repo root. See `docs/agents/domain.md`.
