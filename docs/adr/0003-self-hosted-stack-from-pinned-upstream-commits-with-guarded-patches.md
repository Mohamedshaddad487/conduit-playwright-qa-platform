# Build the self-hosted stack from pinned upstream commits with guarded patches

**Context.** The self-hosted instance needs an ASP.NET Core API and an Angular frontend. Neither upstream project gives us a runnable stack as-is. The upstream API Dockerfile fails today on NuGet audit error NU1903, and the advisory data changes over time, so a pin alone does not fix it. The Angular app has no Dockerfile and hardcodes `https://api.realworld.show/api` in one interceptor, so it cannot point at our API without a source change. The API URL also runs in the user's browser, so it must match what the tests use.

**Decision.** We write our own Dockerfiles (`docker/api/`, `docker/frontend/`) that `git clone` each upstream at an exact commit held in one `ARG` (an **upstream pin**), and apply one small patch each: `NU1903` added to `WarningsNotAsErrors` for the API, and the API origin from a build arg for the frontend. Each patch is guarded: the line it changes must occur exactly once and the result is checked, so the build fails loudly if upstream moves the line. We do not fork, vendor, or use upstream's Dockerfile or prebuilt images. The API pin is the commit the spec-compliance check passed on; moving it means re-running that check.

**Consequences.**
- Reproducible builds with no fork to maintain, and a clear failure when a pin bump breaks a patch.
- Our API Dockerfile duplicates upstream's build and runtime stages and can drift from them.
- The `NU1903` patch suppresses a real advisory. This is acceptable only because the stack is a local and CI test fixture and is never deployed; the README and a comment next to the patch say so.
- The frontend image has the API URL baked in, so changing `API_URL` needs a rebuild.
- Cold builds take roughly 1.5 to 3 minutes each, which CI has to absorb with caching.
