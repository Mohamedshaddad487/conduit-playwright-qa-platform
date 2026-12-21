# Setup and maintenance

## Start and stop the stack

- `npm run stack:up` creates the signing key in the git-ignored `.env` if needed, then builds and starts the API (port 8080) and the frontend (port 4200) and waits until both are healthy. The first build takes minutes.
- `npm run stack:down` stops the stack and removes its volumes, so the next start has an empty database.

## Changing API_URL

`API_URL` is baked into the frontend image when it is built. Changing it requires a rebuild: run `npm run stack:up` again after changing it (the build step picks up the new value).
