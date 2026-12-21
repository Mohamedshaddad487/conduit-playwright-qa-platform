# Conduit frontend for the self-hosted instance, built from an exact upstream commit (the upstream pin).
# Moving the pin means re-checking the four auth-fixture assumptions in issue #6 and the patch anchor below,
# and updating the third-party notices (THIRD_PARTY_NOTICES.md; checklist in docs/setup-and-maintenance.md).
ARG FRONTEND_COMMIT=a7a19c511b0b25aab1d929a4c0fe6ba55aaeff5c

# The build Node is pinned independently of the project Node. It must satisfy the Angular CLI engines
# at the pin (^20.19.0 || ^22.12.0 || >=24.0.0); the app's own package.json range (>=20.11.1) is looser.
FROM oven/bun:1.5.0-alpine AS bun
FROM node:24.24.0-alpine AS build
ARG FRONTEND_COMMIT
# The public API origin the browser will call, for example http://localhost:8080. It is baked into the
# bundle, so changing it requires a rebuild. No default here on purpose: Compose supplies it.
ARG API_URL

COPY --from=bun /usr/local/bin/bun /usr/local/bin/bun
RUN apk add --no-cache git libgcc libstdc++
# Husky (the upstream "prepare" script) is disabled twice: bun install runs with --ignore-scripts and HUSKY=0.
ENV HUSKY=0

# Fail fast on a bad API_URL: an origin only, no /api, no trailing slash, http or https.
RUN set -eu; \
    [ -n "${API_URL:-}" ] || { echo "API_URL is not set. Pass it as a build argument, for example http://localhost:8080" >&2; exit 1; }; \
    case "$API_URL" in http://*|https://*) ;; *) echo "API_URL must start with http:// or https://, got: $API_URL" >&2; exit 1;; esac; \
    case "$API_URL" in */) echo "API_URL must not end with a slash, got: $API_URL" >&2; exit 1;; esac; \
    case "$API_URL" in */api) echo "API_URL must be an origin without /api, got: $API_URL" >&2; exit 1;; esac; \
    echo "$API_URL" | grep -Eq '^https?://[A-Za-z0-9.-]+(:[0-9]+)?$' || { echo "API_URL must be a plain origin (host and optional port), got: $API_URL" >&2; exit 1; }

WORKDIR /src
# No COPY: the app and its realworld submodule (the theme and assets) come from upstream at the pin.
RUN git init -q . \
    && git remote add origin https://github.com/realworld-apps/angular-realworld-example-app.git \
    && git fetch -q --depth 1 origin "${FRONTEND_COMMIT}" \
    && git checkout -q FETCH_HEAD \
    && git submodule update -q --init --depth 1

# Patch: the upstream interceptor hardcodes the public demo API. Point it at API_URL instead.
# Guarded: the old string must occur exactly once, and the source is checked after the replacement.
RUN node -e '\
const fs = require("node:fs");\
const file = "src/app/core/interceptors/api.interceptor.ts";\
const oldBase = "https://api.realworld.show/api";\
const newBase = process.env.API_URL + "/api";\
const src = fs.readFileSync(file, "utf8");\
const count = src.split(oldBase).length - 1;\
if (count !== 1) { console.error("Patch anchor " + oldBase + " found " + count + " times in " + file + ", expected 1: upstream moved"); process.exit(1); }\
const out = src.replace(oldBase, () => newBase);\
if (out.includes(oldBase) || out.split(newBase).length - 1 !== 1) { console.error("Patch was not applied exactly once"); process.exit(1); }\
fs.writeFileSync(file, out);\
'

RUN bun install --frozen-lockfile --ignore-scripts \
    && [ -z "$(git config --get core.hooksPath || true)" ] \
    && bun run build

# The bundle must point at API_URL and must not still contain the public demo host.
RUN set -eu; \
    out=dist/angular-conduit/browser; \
    ls "$out/index.html" >/dev/null; \
    if grep -rF "api.realworld.show" "$out"; then echo "Old public API host is still in the bundle" >&2; exit 1; fi; \
    grep -rlF "${API_URL}/api" "$out" >/dev/null || { echo "API_URL was not found in the bundle" >&2; exit 1; }

FROM nginx:1.31.0-alpine
COPY nginx.conf /etc/nginx/conf.d/default.conf
COPY --from=build /src/dist/angular-conduit/browser /usr/share/nginx/html
EXPOSE 80
