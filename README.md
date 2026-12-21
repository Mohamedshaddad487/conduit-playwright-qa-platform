# Conduit Playwright QA Platform

[![CI](https://github.com/Mohamedshaddad487/conduit-playwright-qa-platform/actions/workflows/ci.yml/badge.svg?branch=main&event=push)](https://github.com/Mohamedshaddad487/conduit-playwright-qa-platform/actions/workflows/ci.yml?query=branch%3Amain+event%3Apush)

This project is a work in progress.

It will be a Playwright and TypeScript QA platform that tests the RealWorld (Conduit) demo app. Documentation will be added as the project takes shape.

## Maintenance notes

- Flaky tests are quarantined with the `@quarantine` tag and run separately on `main`; a weekly stress run finds new candidates. Details are in [docs/setup-and-maintenance.md](docs/setup-and-maintenance.md).
- GitHub disables scheduled workflows in public repositories after 60 days without repository activity, which stops the weekly stress run. Fix: push any commit, or re-enable the workflow in the Actions tab.
