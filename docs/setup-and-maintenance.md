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
