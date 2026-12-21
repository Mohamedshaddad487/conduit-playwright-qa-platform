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
