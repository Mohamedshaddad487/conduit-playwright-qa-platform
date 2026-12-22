# Contributing

## Set up

You need Docker and the Node version in `.nvmrc`.

```sh
npm ci
npx playwright install chromium   # on Linux, add --with-deps
npm run stack:up   # builds and starts the app; the first build takes minutes
npm test
npm run stack:down # stops the app and deletes its data
```

## Before you open a pull request

- Run `npm run typecheck`, `npm run lint`, `npm run format:check` and `npm run test:scripts`.
- Keep one issue per branch and per small pull request.
- Use the words in `GLOSSARY.md`. Decisions are recorded in `docs/adr/`.
- Every spec imports `test` and `expect` from `src/fixtures`.
- This repository is public: never commit secrets, real passwords, local paths or personal information.

A pull request merges when the `static` and `critical` checks are green. Flaky tests and upstream pins are covered in `docs/setup-and-maintenance.md`.
