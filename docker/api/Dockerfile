# Conduit API for the self-hosted instance, built from an exact upstream commit (the upstream pin).
# Moving the pin means re-running the official Hurl spec suite and updating the third-party notices (THIRD_PARTY_NOTICES.md; checklist in docs/setup-and-maintenance.md).
ARG API_COMMIT=0b3599256ed4acbf839f10d5cc265f09f942135e

FROM mcr.microsoft.com/dotnet/sdk:10.0.403 AS build
ARG API_COMMIT
RUN apt-get update && apt-get install -y --no-install-recommends git ca-certificates \
    && rm -rf /var/lib/apt/lists/*
WORKDIR /src
# Upstream moved to realworld-apps/aspnetcore-realworld-example-app; re-verify this location when bumping the pin.
RUN git init -q . \
    && git remote add origin https://github.com/realworld-apps/aspnetcore-realworld-example-app.git \
    && git fetch -q --depth 1 origin "${API_COMMIT}" \
    && git checkout -q FETCH_HEAD

# Patch: the NuGet audit advisory NU1903 fails the upstream build because TreatWarningsAsErrors is on.
# This suppresses a real advisory and is acceptable only because the stack is a local and CI test
# fixture that is never deployed. REMOVE THIS PATCH once upstream fixes the vulnerable package.
# Guarded: the anchor line must occur exactly once, and the result is checked.
RUN set -eu; \
    anchor='<TreatWarningsAsErrors>true</TreatWarningsAsErrors>'; \
    patch='<WarningsNotAsErrors>NU1903</WarningsNotAsErrors>'; \
    count=$(grep -cF "$anchor" Directory.Build.props || true); \
    [ "$count" = "1" ] || { echo "Patch anchor found $count times in Directory.Build.props, expected 1: upstream moved" >&2; exit 1; }; \
    sed -i "s|${anchor}|${anchor}\n    ${patch}|" Directory.Build.props; \
    [ "$(grep -cF "$patch" Directory.Build.props)" = "1" ] || { echo "Patch was not applied exactly once" >&2; exit 1; }

RUN dotnet restore Conduit.slnx --locked-mode \
    && dotnet run --project build/build.csproj --no-restore -- publish --check-format

FROM mcr.microsoft.com/dotnet/aspnet:10.0.14 AS base
WORKDIR /app
COPY --from=build /src/publish .
RUN mkdir /data && chown app:app /data
ENV Database__Provider=sqlite \
    ConnectionStrings__Conduit="Data Source=/data/realworld.db"
USER app
EXPOSE 8080
ENTRYPOINT ["dotnet", "Conduit.dll"]
