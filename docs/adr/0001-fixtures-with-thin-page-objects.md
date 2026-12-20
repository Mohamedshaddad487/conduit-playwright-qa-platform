# Fixtures with thin page objects instead of the official plain helpers

**Context.** The official RealWorld e2e specs use plain helper functions that take `Page` or `APIRequestContext`, with CSS-class selectors, and no page objects or custom fixtures. We want this project to read as a structured QA platform, and the author comes from a .NET background where "a class per page, injected" is the familiar shape.

**Decision.** Tests receive custom Playwright fixtures (`test.extend`) that wrap small **page objects** (UI) and **API clients** (API and hybrid). Page objects hold locators and actions only; assertions stay in the tests. Locators are user-facing first (`getByRole`, `getByLabel`, `getByPlaceholder`), with CSS classes only inside page objects as a last resort. We keep the official idea of cheap API setup instead of slow UI setup, as an API-client fixture used by hybrid tests.

**Consequences.**
- More files than the official helper style for an app this small: one class per page or resource, plus fixture wiring in `src/fixtures/index.ts`.
- A locator change is fixed in one page object, not in every spec.
- Specs are not copy-compatible with the official specs, so we cannot drop them in or diff against them directly.
