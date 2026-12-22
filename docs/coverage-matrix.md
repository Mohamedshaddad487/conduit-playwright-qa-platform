# Coverage matrix

The plan for the tests this project still needs. It lists every page and user-visible function of the Conduit frontend and every API endpoint with its meaningful variations, the level each should be tested at, and whether a test already covers it. It is a planning document: it adds no test. Vocabulary is in [GLOSSARY.md](../GLOSSARY.md); the decision behind the fixtures and page objects is [ADR 0001](adr/0001-fixtures-with-thin-page-objects.md).

## Scope

- **In scope:** every page and every user-visible function of the app, and every API endpoint, tested on Chromium with a desktop viewport only.
- **Out of scope, by decision:** other browsers (Firefox, WebKit), mobile or responsive layouts, accessibility checks, performance and visual regression. The tables have no rows for them.
- **"Complete" means:** no row stays a gap at the end unless it is marked out of scope with a one-line reason.
- **Target:** the self-hosted instance only. The three `smoke` tests run against the public demo, are read-only, and are not counted here.
- **Sources:** the frontend at the pinned commit (every route, page, component and form was read), the RealWorld API spec (`specs/api` of the frontend's `realworld` submodule) and the behaviour of the pinned backend, checked by running the stack where the spec was unclear.
- **Baseline today:** 197 tests in the `ui`, `api` and `hybrid` projects (54 ui, 101 api, 42 hybrid), 5 of them `@critical`.

## How to read the tables

- **Row IDs** (`U001` for UI, `A001` for API) are stable and are what the proposed tickets refer to.
- **Level** is the cheapest level that can verify the row. A rule the API enforces (validation, permissions, status codes, filters) is an `api` row. A `ui` row is behaviour of the UI itself (what is displayed, navigation, forms). A `hybrid` row sets up or verifies state through the API while the behaviour under test is in the UI.
- **Status** is `Covered` with the test file and title, `Gap`, or `Out of scope` with a one-line reason. "Gap (same test as X)" means one new test covers both rows.
- **Priority** is `high` for core paths, security and the behaviours the frontend source makes explicit, `medium` for the main failure paths, `low` for boundaries and cosmetic behaviour.
- A covered row means an existing test asserts that behaviour. Where a test only touches it in passing, the row says so or stays a gap.

## Known app bugs and quirks

Rows that touch one of these name it. A test that pins a bug asserts what the user sees today, carries a comment naming the bug, and is never skipped, weakened or tagged `@quarantine`. When the app is fixed, that test fails, which is the signal to update it.

| ID | Where | Behaviour | How the tests treat it |
| --- | --- | --- | --- |
| K1 | Home | A global-feed response that arrives after switching to a tag or to Your Feed overwrites the list (each query is subscribed without cancelling). | Tests wait for the global feed to finish loading before switching, as the existing hybrid tests do. No test asserts the race itself. |
| K2 | Unknown routes | The app has no not-found route. An undefined path shows only the header and the footer: the router fails, rewrites the URL to `/` and renders no page (not even the home page). | The test asserts what a user sees today (header and footer, no page content) and carries a comment naming K2. It fails when the app is fixed, which is the signal to update it. |
| K3 | Article page, Profile | `/article/:slug` and `/profile/:username` with an unknown value show a blank page: the 404 reaches the page as `{ article: [...] }` but the page reads `{ errors: ... }`, so no message is shown. | Same treatment as K2: assert the blank page today, with a comment naming K3. |
| K4 | Editor, edit article | `/editor/:slug` with an unknown slug shows an empty form and no error. | Same treatment as K2, with a comment naming K4. |
| K5 | Article page, Comments | After posting, the page puts the new comment on top; the API and a reload list comments oldest first. | The UI test asserts only the order right after posting. The API test asserts the oldest-first order. Neither asserts the other. |
| K6 | Editor, new article | The duplicate-tag check is case-sensitive: `a` and `A` become two tags. | The duplicate test uses an exact duplicate and does not assert the case behaviour. |
| K7 | API | The API does not keep the order tags were entered in (see the comment in the existing tags UI test), and the tag list is sorted by the API. | Tests compare tags as a set, never as a list. |
| K8 | API | Behaviour the spec leaves open and the backend handles leniently: emails differing only in case, usernames with spaces, the `Bearer` scheme, following yourself, blank values on article update, `limit` of 0 or below, an invalid token on public endpoints. | Rows are marked out of scope and no test asserts them, so a later backend change cannot break a test for behaviour nobody specified. |
| K9 | API | `GET /articles/:slug` (and the favorite response) report `author.following` as false for a reader who follows the author; the profile, article list and feed endpoints report true. | The A053 test asserts `false` today, checks the profile endpoint says `true`, and carries a comment naming K9. It fails when the backend is fixed, which is the signal to update it. |

## Rules for the future tests

- None of them is tagged `@critical` or `@quarantine`: the critical gate stays at exactly 5 tests.
- None is skipped, `fixme`d or weakened.
- They follow the fixture conventions in [CLAUDE.md](../CLAUDE.md): specs import `test` and `expect` from the fixtures module; UI specs that need a signed-in user request `authenticatedPage` together with the page-object fixtures; register, login, logout, protected-route and signed-out tests use `unauthenticatedPage`; public pages where authentication is not the subject use plain `page`.
- Test users are created by the test itself with unique credentials. Articles, tags and comments get unique names so parallel tests never collide.
- Each ticket stays one pull request of at most about 10 tests, with API and UI work in separate tickets.

## UI coverage

| Area | Item | Scenario | Level | Status | Priority |
| --- | --- | --- | --- | --- | --- |
| Home | Global feed | **U001** Visitor opens `/`: banner shown, Global Feed tab selected, no Your Feed tab | ui | Covered: `tests/ui/home.spec.ts` — "a visitor on the home page sees the banner and the Global Feed tab selected, and no Your Feed tab" | low |
| Home | Global feed | **U002** Signed-in user opens `/`: no banner, Your Feed and Global Feed tabs shown | ui | Covered: `tests/ui/home.spec.ts` — "a signed-in user on the home page sees the Your Feed and Global Feed tabs and no banner" | low |
| Home | Global feed | **U003** An article seeded through the API is on page 1 of the global feed | hybrid | Covered: `tests/hybrid/articles.spec.ts` — "an article seeded through the API appears on page 1 of the global feed" | high |
| Home | Article card | **U004** Card shows title, description, author, date, tags and favorites count of a seeded article | hybrid | Covered: `tests/hybrid/home.spec.ts` — "an article card shows the article's title, description, author, date, tags and favorites count" | medium |
| Home | Article card | **U005** Title or "Read more..." opens the article page; author name opens the author profile | hybrid | Covered: `tests/hybrid/home.spec.ts` — "an article card's title and Read more open the article, and its author name opens the author's profile" | medium |
| Home | Favorite from a card | **U006** Signed-in user favorites then unfavorites from a card: count goes 0, 1, 0 and the API agrees each time | hybrid | Covered: `tests/hybrid/favorites.spec.ts` — "a signed-in user favorites and then unfavorites an article from its card, confirmed through the API each time" | high |
| Home | Favorite from a card | **U007** Visitor clicks the favorite button on a card and is sent to `/register` | hybrid | Covered: `tests/hybrid/favorites.spec.ts` — "a visitor who clicks the favorite button on an article card is sent to the sign-up page" | medium |
| Home | Your Feed | **U008** Shows only the articles of followed authors, not the user's own | hybrid | Covered: `tests/hybrid/follows.spec.ts` — "Your Feed shows only the articles of followed authors" | high |
| Home | Your Feed | **U009** Empty state "Your feed is empty..." for a user who follows nobody | ui | Covered: `tests/ui/home.spec.ts` — "Your Feed of a user who follows nobody shows the empty-feed message" | medium |
| Home | Your Feed | **U010** Visitor who opens `/?feed=following` is sent to `/login` | ui | Covered: `tests/ui/protected-routes.spec.ts` — "a visitor who opens Your Feed is sent to the login page" | high |
| Home | Your Feed | **U011** Reloading `/?feed=following` keeps the Your Feed tab selected and the list loaded (see K1) | ui | Covered: `tests/ui/home.spec.ts` — "reloading Your Feed keeps the Your Feed tab selected and its list loaded" | low |
| Home | Your Feed | **U012** Eleven followed articles give two pages; page 2 keeps `feed=following` in the URL (see K1) | hybrid | Covered: `tests/hybrid/pagination.spec.ts` — "eleven articles from followed authors spread Your Feed over two pages and page 2 keeps the feed in the URL" | medium |
| Home | Tag sidebar | **U013** A new article's tag is listed under Popular Tags (the tag filter test clicks it) | hybrid | Covered: `tests/hybrid/tags.spec.ts` — "the tag filter shows only the articles with that tag" | medium |
| Home | Tag sidebar | **U014** Empty sidebar message "No tags are here... yet." | hybrid | Out of scope: needs a database with no tags; the shared stack always has some after the first article | low |
| Home | Tag filter | **U015** Clicking a tag goes to `/tag/:tag` and lists only the articles with that tag (see K1) | hybrid | Covered: `tests/hybrid/tags.spec.ts` — "the tag filter shows only the articles with that tag" | high |
| Home | Tag filter | **U016** Opening `/tag/:tag` directly (deep link) shows the filtered list and the tag tab (see K1) | hybrid | Covered: `tests/hybrid/tags.spec.ts` — "a tag page opened directly shows the tag tab and only the articles with that tag" | medium |
| Home | Tag filter | **U017** A tag with no articles (`/tag/unknown`) shows "No articles are here... yet." | ui | Covered: `tests/ui/home.spec.ts` — "a tag no article carries shows the empty-list message, also on a page beyond the last" | medium |
| Home | Tag filter | **U018** Clicking Global Feed while a tag is selected leaves the filter and lists the unfiltered feed | hybrid | Covered: `tests/hybrid/tags.spec.ts` — "clicking Global Feed while a tag is selected leaves the filter and lists the unfiltered feed" | low |
| Home | Empty state | **U019** Empty global feed message | ui | Out of scope: the global feed is never empty on the shared stack; the same empty-state component is covered by the unknown-tag row | low |
| Home | Pagination | **U020** Eleven articles under one tag give two pages, the oldest on page 2 | hybrid | Covered: `tests/hybrid/pagination.spec.ts` — "eleven articles under one tag spread over two pages, the oldest on page 2" | high |
| Home | Pagination | **U021** Exactly ten articles give one page button (boundary) | hybrid | Covered: `tests/hybrid/pagination.spec.ts` — "exactly ten articles under one tag fit on one page with a single page button" | low |
| Home | Pagination | **U022** `?page=2` on a tag route is kept on reload and marks button 2 active | hybrid | Covered: `tests/hybrid/pagination.spec.ts` — "page 2 of a tag is kept on reload and its page button is marked active" | medium |
| Home | Pagination | **U023** A page beyond the last (`/tag/unknown?page=9`) shows the empty state without an error | ui | Covered: `tests/ui/home.spec.ts` — "a tag no article carries shows the empty-list message, also on a page beyond the last" | low |
| Register | Sign up | **U024** A visitor registers and lands on the home feed signed in | ui | Covered: `tests/ui/register.spec.ts` — "a visitor can register and is signed in on the home feed" | high |
| Register | Sign up | **U025** The session survives a reload | ui | Covered: `tests/ui/register.spec.ts` — "a registered visitor stays signed in after reloading the page" | high |
| Register | Sign up | **U026** Email already taken: "email has already been taken" shown, stays on `/register` | ui | Covered: `tests/ui/register.spec.ts` — "registering with an email already taken shows an error and stays on the form" | medium |
| Register | Sign up | **U027** Username already taken shows the server error | ui | Out of scope: same error-list path as the email row; the 409 rule is covered at api level | low |
| Register | Sign up | **U028** Malformed email: "email is invalid" shown by the form itself, stays on `/register` | ui | Covered: `tests/ui/register.spec.ts` — "registering with a malformed email shows that it is invalid without calling the API" | medium |
| Register | Sign up | **U029** Password shorter than 8 characters shows the server error | ui | Out of scope: same error-list path as the email row; the rule itself is a gap at api level | low |
| Register | Sign up | **U030** Sign up button is disabled until username, email and password are all filled | ui | Covered: `tests/ui/register.spec.ts` — "the Sign up button is disabled until username, email and password are all filled" | medium |
| Register | Redirects | **U031** A signed-in user who opens `/register` is sent to `/` | ui | Covered: `tests/ui/register.spec.ts` — "a signed-in user who opens the sign-up page is sent to the home page" | high |
| Register | Links | **U032** "Have an account?" opens `/login` | ui | Covered: `tests/ui/register.spec.ts` — ""Have an account?" on the sign-up page opens the sign-in page" | low |
| Login | Sign in | **U033** A registered user signs in and lands on the home feed | ui | Covered: `tests/ui/login.spec.ts` — "a registered user can sign in and is on the home feed" | high |
| Login | Sign in | **U034** Wrong password: "credentials invalid" shown, stays on `/login` | ui | Covered: `tests/ui/login.spec.ts` — "signing in with a wrong password shows an error and stays on the form" | high |
| Login | Sign in | **U035** Unknown email shows the same "credentials invalid" message | ui | Out of scope: same message and path as the wrong-password row; the 401 rule is a gap at api level | low |
| Login | Sign in | **U036** Malformed email: "email is invalid" shown by the form itself, stays on `/login` | ui | Covered: `tests/ui/login.spec.ts` — "signing in with a malformed email shows that it is invalid without calling the API" | medium |
| Login | Sign in | **U037** Sign in button is disabled until email and password are filled | ui | Covered: `tests/ui/login.spec.ts` — "the Sign in button is disabled until email and password are filled" | low |
| Login | Sign in | **U038** The session survives a reload after signing in | ui | Out of scope: same token storage path as the register reload row | low |
| Login | Redirects | **U039** A signed-in user who opens `/login` is sent to `/` | ui | Covered: `tests/ui/login.spec.ts` — "a signed-in user who opens the sign-in page is sent to the home page" | high |
| Login | Links | **U040** "Need an account?" opens `/register` | ui | Covered: `tests/ui/login.spec.ts` — ""Need an account?" on the sign-in page opens the sign-up page" | low |
| Login | Stale session | **U041** A stored token the API rejects signs the user out: a protected route sends the visitor to `/login` | ui | Covered: `tests/ui/login.spec.ts` — "a stored token the API rejects signs the user out and a protected route opens the sign-in page" | medium |
| Settings | Form | **U042** The form is filled with the current username, email, bio and image | ui | Covered: `tests/ui/settings.spec.ts` — "the settings form is filled with the current username, email, bio and image" | medium |
| Settings | Update | **U043** A bio saved in settings is shown on the profile | ui | Covered: `tests/ui/settings.spec.ts` — "a bio saved in settings is shown on the user profile" | high |
| Settings | Update | **U044** A username change is shown on the profile and in the header | ui | Covered: `tests/ui/settings.spec.ts` — "a username changed in settings is shown on the profile and in the header" | high |
| Settings | Update | **U045** An email change: the new email signs in through the API, the old one does not | hybrid | Covered: `tests/hybrid/settings.spec.ts` — "an email changed in settings signs in through the API and the old email no longer does" | medium |
| Settings | Update | **U046** An image URL change is shown as the avatar in the header and on the profile | ui | Covered: `tests/ui/settings.spec.ts` — "an image URL saved in settings is the avatar in the header and on the profile, and a cleared bio leaves no bio text" | low |
| Settings | Update | **U047** Clearing the bio leaves the profile without bio text | ui | Covered: `tests/ui/settings.spec.ts` — "an image URL saved in settings is the avatar in the header and on the profile, and a cleared bio leaves no bio text" | low |
| Settings | Update | **U048** A new password is the one that signs the user in next time | ui | Covered: `tests/ui/settings.spec.ts` — "a password changed in settings is the one that signs the user in next time" | high |
| Settings | Update | **U049** An empty password field keeps the old password: after saving a bio the old password still signs in through the API | hybrid | Covered: `tests/hybrid/settings.spec.ts` — "saving settings with an empty password field keeps the old password" | high |
| Settings | Update | **U050** Email or username already taken by another user shows the server error and stays on `/settings` | hybrid | Covered: `tests/hybrid/settings.spec.ts` — "an email or username taken by another user, or a malformed email, shows the server error and stays on settings" | medium |
| Settings | Update | **U051** Malformed email shows "email is invalid" | ui | Covered: `tests/hybrid/settings.spec.ts` — "an email or username taken by another user, or a malformed email, shows the server error and stays on settings" | low |
| Settings | Logout | **U052** Logging out signs the user out and returns to `/` | ui | Covered: `tests/ui/settings.spec.ts` — "logging out from settings signs the user out" | high |
| Settings | Logout | **U053** After logging out, opening `/settings` sends the visitor to `/login` | ui | Covered: `tests/ui/settings.spec.ts` — "after logging out, opening settings sends the visitor to the login page" | medium |
| Settings | Access | **U054** A visitor who opens `/settings` is sent to `/login` | ui | Covered: `tests/ui/protected-routes.spec.ts` — "a visitor who opens settings is sent to the login page" | high |
| Settings | Access | **U055** A user reaches settings from their own profile | ui | Covered: `tests/ui/profile.spec.ts` — "a user opens their settings from their own profile" | medium |
| Editor, new article | Publish | **U056** A signed-in user publishes an article and sees it | ui | Covered: `tests/ui/articles.spec.ts` — "a signed-in user can create an article and see it published" | high |
| Editor, new article | Publish | **U057** Tags entered in the editor are shown on the published article | ui | Covered: `tests/ui/articles.spec.ts` — "an article published with tags shows them on the article page" | high |
| Editor, new article | Publish | **U058** An empty form is not published and shows the three missing fields | ui | Covered: `tests/ui/articles.spec.ts` — "an empty article form is not published and shows the missing fields" | high |
| Editor, new article | Publish | **U059** A single missing field shows only its own error | ui | Out of scope: same error-list path as the empty-form row; each field's rule is a gap at api level | low |
| Editor, new article | Tags | **U060** An empty or whitespace-only tag is not added | ui | Covered: `tests/ui/editor.spec.ts` — "an empty or whitespace-only tag is not added" | high |
| Editor, new article | Tags | **U061** A tag cannot be added twice (exact duplicate ignored; case differences are separate tags, see K6) | ui | Covered: `tests/ui/editor.spec.ts` — "a tag cannot be added twice" | high |
| Editor, new article | Tags | **U062** Enter adds the tag as a pill, clears the field and does not submit the form | ui | Covered: `tests/ui/editor.spec.ts` — "Enter in the tag field adds a pill, clears the field and does not submit the form" | medium |
| Editor, new article | Tags | **U063** The remove icon on a tag pill removes it and the article is published without it | ui | Covered: `tests/ui/editor.spec.ts` — "a tag removed with its remove icon is not published with the article" | medium |
| Editor, new article | Tags | **U064** A tag typed but not confirmed with Enter is still published with the article | ui | Covered: `tests/ui/editor.spec.ts` — "a tag typed but not confirmed with Enter is still published with the article" | low |
| Editor, new article | Access | **U065** A visitor who opens `/editor` is sent to `/login` | ui | Covered: `tests/ui/protected-routes.spec.ts` — "a visitor who opens the new-article editor is sent to the login page" | high |
| Editor, edit article | Load | **U066** `/editor/:slug` loads the existing title, description, body and tags | hybrid | Covered: `tests/hybrid/editor.spec.ts` — "the editor of an existing article loads its title, description, body and tags" | high |
| Editor, edit article | Save | **U067** The author edits the body and sees the change on the article page | ui | Covered: `tests/ui/articles.spec.ts` — "the author edits a published article and sees the change" | high |
| Editor, edit article | Save | **U068** Changing the title opens the article under its new slug | hybrid | Covered: `tests/hybrid/editor.spec.ts` — "changing the title in the editor opens the article under its new slug" | medium |
| Editor, edit article | Save | **U069** Adding one tag and removing another is saved | hybrid | Covered: `tests/hybrid/editor.spec.ts` — "a tag added and another removed in the editor are saved" | medium |
| Editor, edit article | Access | **U070** Another user who opens `/editor/:slug` of someone else's article is sent to `/` | hybrid | Covered: `tests/hybrid/editor.spec.ts` — "another user who opens the editor of someone else's article is sent to the home page" | high |
| Editor, edit article | Access | **U071** A visitor who opens `/editor/:slug` is sent to `/login` | ui | Covered: `tests/ui/protected-routes.spec.ts` — "a visitor who opens an article's editor is sent to the login page" | medium |
| Editor, edit article | Not found | **U072** An unknown slug shows an empty form and no error (known bug K4); the test states what is shown today | ui | Covered: `tests/ui/editor.spec.ts` — "an unknown slug in the editor shows an empty form and no error" | low |
| Editor, edit article | Save | **U073** Blank values on an existing article | ui | Out of scope: the API ignores blank values on update, so the UI shows no error; unspecified behaviour (K8), not asserted | low |
| Article page | Content | **U074** Title, body and tags of a published article | ui | Covered: `tests/ui/articles.spec.ts` — "an article published with tags shows them on the article page" | high |
| Article page | Markdown | **U075** Headings, bold text, links and lists in the body are rendered as HTML | hybrid | Covered: `tests/hybrid/markdown.spec.ts` — "headings, bold text, links and lists in an article body are rendered as HTML" | high |
| Article page | Markdown | **U076** Script tags and event-handler attributes in the body are not executed (sanitized) | hybrid | Covered: `tests/hybrid/markdown.spec.ts` — "script tags and event-handler attributes in an article body are not executed" | high |
| Article page | Visitor view | **U077** A visitor sees title, body, tags, author link, Follow and Favorite buttons and the existing comments without delete icons | hybrid | Covered: `tests/hybrid/articles.spec.ts` — "a visitor sees the article, its author, the follow and favorite buttons and the comments without delete icons" | medium |
| Article page | Visitor view | **U078** A visitor sees "Sign in or sign up to add comments" and no comment box | hybrid | Covered: `tests/hybrid/comments.spec.ts` — "a visitor who is not signed in sees no comment box on an article" | high |
| Article page | Visitor view | **U079** A visitor clicks Favorite and is sent to `/register` | hybrid | Covered: `tests/hybrid/favorites.spec.ts` — "a visitor who clicks Favorite on an article page is sent to the sign-up page" | medium |
| Article page | Visitor view | **U080** A visitor clicks Follow and is sent to `/login` | hybrid | Covered: `tests/hybrid/follows.spec.ts` — "a visitor who clicks Follow on an article page is sent to the login page" | medium |
| Article page | Author view | **U081** The author sees Edit and Delete and no Follow or Favorite buttons | hybrid | Covered: `tests/hybrid/articles.spec.ts` — "the author sees edit and delete controls and no follow or favorite buttons" | medium |
| Article page | Author view | **U082** Edit opens the editor with the article | ui | Covered: `tests/ui/articles.spec.ts` — "the author edits a published article and sees the change" | high |
| Article page | Author view | **U083** Delete removes the article, returns to `/` and the API no longer finds it | hybrid | Covered: `tests/hybrid/articles.spec.ts` — "an article deleted in the UI is no longer found through the API" | high |
| Article page | Other user view | **U084** Another signed-in user sees Favorite and no Edit or Delete controls | hybrid | Covered: `tests/hybrid/articles.spec.ts` — "another user's article offers no edit or delete controls" | high |
| Article page | Favorite | **U085** Favorite flips the button to "Unfavorite Article (1)" and the API count is 1 | hybrid | Covered: `tests/hybrid/favorites.spec.ts` — "an article favorited in the UI has its favorites count raised in the API" | high |
| Article page | Favorite | **U086** Unfavorite returns the count to 0 and the API agrees; the control below the body shows the same state | hybrid | Covered: `tests/hybrid/favorites.spec.ts` — "an article unfavorited in the UI is back to 0 favorites in the API and in both favorite controls" | medium |
| Article page | Follow | **U087** Follow then Unfollow the author flips the button each time and the API agrees | hybrid | Covered: `tests/hybrid/follows.spec.ts` — "an article's author followed and then unfollowed from the article page is confirmed through the API each time" | medium |
| Article page | Comments | **U088** Post a comment and delete it, confirmed through the API | hybrid | Covered: `tests/hybrid/comments.spec.ts` — "a comment posted and then deleted in the UI is confirmed through the API each time" | high |
| Article page | Comments | **U089** A newly posted comment is shown above older ones and the box is cleared; order after reload is not asserted (K5) | hybrid | Covered: `tests/hybrid/comments.spec.ts` — "a newly posted comment is shown above the older ones and the comment box is cleared" | low |
| Article page | Comments | **U090** An empty comment shows "body can't be blank" and adds nothing | hybrid | Covered: `tests/hybrid/comments.spec.ts` — "an empty comment shows that the body is required and adds nothing" | medium |
| Article page | Comments | **U091** Only the comment's author sees the delete icon: the user's own comment has it, another user's comment does not | hybrid | Covered: `tests/hybrid/comments.spec.ts` — "only the comment's author sees its delete icon" | high |
| Article page | Comments | **U092** A comment containing HTML is shown as plain text | hybrid | Covered: `tests/hybrid/comments.spec.ts` — "a comment containing HTML is shown as plain text" | medium |
| Article page | Not found | **U093** An unknown slug shows no article and no error (known bug K3); the test states what is shown today | ui | Covered: `tests/ui/articles.spec.ts` — "an unknown article slug shows a blank page and no error" | low |
| Profile | Header | **U094** A visitor sees the username, bio and the default avatar of a user without an image | ui | Covered: `tests/ui/profile.spec.ts` — "a visitor sees the username, bio and default avatar of a user without an image" | medium |
| Profile | My Posts tab | **U095** The default tab lists the user's own articles and not other users' | hybrid | Covered: `tests/hybrid/profile.spec.ts` — "a profile's My Posts tab lists the user's own articles and not other users'" | high |
| Profile | Favorited tab | **U096** The Favorited Posts tab opens `/profile/:username/favorites` and lists the favorited articles | hybrid | Covered: `tests/hybrid/profile.spec.ts` — "a profile's Favorited Posts tab lists the articles the user favorited" | high |
| Profile | Empty states | **U097** A user with no articles and no favorites sees "No articles are here... yet." on both tabs | ui | Covered: `tests/ui/profile.spec.ts` — "a user with no articles and no favorites sees the empty message on both tabs" | medium |
| Profile | Pagination | **U098** Eleven articles by one author give two pages on My Posts | hybrid | Covered: `tests/hybrid/profile.spec.ts` — "eleven articles by one author spread over two pages of the profile's My Posts" | low |
| Profile | Follow | **U099** Follow then Unfollow another user, confirmed through the API | hybrid | Covered: `tests/hybrid/follows.spec.ts` — "a user followed and then unfollowed in the UI is confirmed through the API each time" | high |
| Profile | Follow | **U100** A profile already followed loads with the Unfollow button | hybrid | Covered: `tests/hybrid/profile.spec.ts` — "a profile the user already follows loads with the Unfollow button" | low |
| Profile | Follow | **U101** A visitor clicks Follow and is sent to `/login` | ui | Covered: `tests/ui/profile.spec.ts` — "a visitor who clicks Follow on a profile is sent to the login page" | medium |
| Profile | Own vs other | **U102** Own profile shows Edit Profile Settings (opens `/settings`) | ui | Covered: `tests/ui/profile.spec.ts` — "a user opens their settings from their own profile" | medium |
| Profile | Own vs other | **U103** Own profile has no Follow button; another user's profile has Follow and no Edit Profile Settings | ui | Covered: `tests/ui/profile.spec.ts` — "the user's own profile has no Follow button and another user's has Follow and no settings link" | low |
| Profile | Not found | **U104** An unknown username shows no profile and no error (known bug K3); the test states what is shown today | ui | Covered: `tests/ui/profile.spec.ts` — "an unknown username shows a blank profile page and no error" | low |
| Header and navigation | Visitor header | **U105** Shows Home, Sign in and Sign up, and no New Article, Settings or username | ui | Covered: `tests/ui/navigation.spec.ts` — "a visitor sees Home, Sign in and Sign up in the header, and no New Article, Settings or username" | medium |
| Header and navigation | Signed-in header | **U106** Shows Home, New Article, Settings and the username, and no Sign in or Sign up | ui | Covered: `tests/ui/navigation.spec.ts` — "a signed-in user sees Home, New Article, Settings and their username in the header, and no Sign in or Sign up" | medium |
| Header and navigation | Links | **U107** Visitor: logo and Home go to `/`, Sign in to `/login`, Sign up to `/register` | ui | Covered: `tests/ui/navigation.spec.ts` — "a visitor's header links open the home, sign-in and sign-up pages" | medium |
| Header and navigation | Links | **U108** Signed in: New Article goes to `/editor`, Settings to `/settings`, the username to the profile, Home to `/` | ui | Covered: `tests/ui/navigation.spec.ts` — "a signed-in user's header links open the editor, settings, their profile and the home page" | medium |
| Header and navigation | Footer | **U109** The footer shows the attribution link and the logo goes to `/` | ui | Covered: `tests/ui/navigation.spec.ts` — "the footer shows the link to the RealWorld project and its logo opens the home page" | low |
| Header and navigation | Auth unavailable | **U110** When `GET /api/user` fails with a server error the header shows "Connecting..." and keeps the token (answered with `page.route`) | ui | Covered: `tests/ui/navigation.spec.ts` — "when the current user cannot be loaded because of a server error, the header shows Connecting... and the token is kept" | low |
| Header and navigation | Active link | **U111** Highlight of the current link | ui | Out of scope: visual state only; visual regression is out of scope | low |
| Header and navigation | Session expiry | **U112** A 401 from an API call other than `GET /api/user` signs the user out | ui | Out of scope: cannot be triggered without request interception on a real token; the stale-token row covers the sign-out | low |
| Unknown routes | Unknown path | **U113** A path the app does not define (visitor and signed in) shows only the header and footer, no not-found page (known bug K2); the test states what is shown today | ui | Covered: `tests/ui/navigation.spec.ts` — "a path the app does not define shows only the header and the footer, signed out and signed in" | low |

## API coverage

| Area | Item | Scenario | Level | Status | Priority |
| --- | --- | --- | --- | --- | --- |
| Register | POST /users | **A001** 201 with the user and a token | api | Covered: `tests/api/register.spec.ts` — "registering a new user returns 201 with the user and a token" | high |
| Register | POST /users | **A002** 409 for an email already taken | api | Covered: `tests/api/register.spec.ts` — "registering with an email already taken returns 409" | high |
| Register | POST /users | **A003** 409 for a username already taken | api | Covered: `tests/api/register.spec.ts` — "registering with a username already taken returns 409" | high |
| Register | POST /users | **A004** 422 for blank username, email and password, naming each field | api | Covered: `tests/api/register.spec.ts` — "registering with blank fields returns 422 naming each field" | high |
| Register | POST /users | **A005** 422 for a malformed email ("is invalid") | api | Covered: `tests/api/register.spec.ts` — "registering with a malformed email returns 422 "is invalid"" | medium |
| Register | POST /users | **A006** 422 for a password shorter than 8 characters; exactly 8 is accepted (boundary) | api | Covered: `tests/api/register.spec.ts` — "a password of 7 characters is rejected with 422 and one of exactly 8 is accepted" | medium |
| Register | POST /users | **A007** A username longer than 256 characters returns 422; 256 is accepted (boundary) | api | Covered: `tests/api/register.spec.ts` — "a username of 257 characters is rejected with 422 and one of 256 is accepted" | low |
| Register | POST /users | **A008** 422 when the `user` object is missing or the JSON is malformed | api | Covered: `tests/api/register.spec.ts` — "registering without the user object or with malformed JSON returns 422" | low |
| Register | POST /users | **A009** Emails differing only in case, or usernames with spaces | api | Out of scope: the spec is silent and the backend is lenient (K8); asserting it would pin a quirk | low |
| Login | POST /users/login | **A010** 200 with a token for registered credentials | api | Covered: `tests/api/login.spec.ts` — "logging in with a registered test user returns 200 with a token" | high |
| Login | POST /users/login | **A011** 401 for a wrong password | api | Covered: `tests/api/login.spec.ts` — "logging in with a wrong password returns 401" | high |
| Login | POST /users/login | **A012** 422 for blank email and password, naming each field | api | Covered: `tests/api/login.spec.ts` — "logging in with blank fields returns 422 naming each field" | medium |
| Login | POST /users/login | **A013** 401 for an email that is not registered (same body as a wrong password) | api | Covered: `tests/api/login.spec.ts` — "logging in with an email that is not registered returns 401 like a wrong password" | medium |
| Login | POST /users/login | **A014** 422 for a malformed email | api | Covered: `tests/api/login.spec.ts` — "logging in with a malformed email returns 422" | medium |
| Current user | GET /user | **A015** 200 with the user for a valid token | api | Covered: `tests/api/user.spec.ts` — "the current user is returned for a valid token" | high |
| Current user | GET /user | **A016** 401 without a token | api | Covered: `tests/api/user.spec.ts` — "the current user without a token returns 401" | high |
| Current user | GET /user | **A017** 401 with an invalid token | api | Covered: `tests/api/user.spec.ts` — "the current user with an invalid token returns 401" | high |
| Current user | PUT /user | **A018** Bio and image update is returned by the next GET | api | Covered: `tests/api/user.spec.ts` — "updating the bio and image is returned by the next current-user call" | high |
| Current user | PUT /user | **A019** 409 for an email already taken | api | Covered: `tests/api/user.spec.ts` — "updating the email to one already taken returns 409" | high |
| Current user | PUT /user | **A020** 401 without a token | api | Covered: `tests/api/user.spec.ts` — "updating the user without a token returns 401" | high |
| Current user | PUT /user | **A021** A new username is returned by the next GET and its profile is found under the new name | api | Covered: `tests/api/user.spec.ts` — "a new username is returned by the next current-user call and the profile moves to it" | medium |
| Current user | PUT /user | **A022** 409 for a username already taken | api | Covered: `tests/api/user.spec.ts` — "updating the username to one already taken returns 409 and keeps the old one" | medium |
| Current user | PUT /user | **A023** 422 for a blank username or a blank email | api | Covered: `tests/api/user.spec.ts` — "a blank or null username, email or password returns 422 and changes nothing" | medium |
| Current user | PUT /user | **A024** 422 for a malformed email | api | Covered: `tests/api/user.spec.ts` — "a malformed email returns 422 and keeps the old email" | medium |
| Current user | PUT /user | **A025** 422 for a password shorter than 8 characters | api | Covered: `tests/api/user.spec.ts` — "a password shorter than 8 characters returns 422 and the old password still signs in" | medium |
| Current user | PUT /user | **A026** A new password signs in and the old one returns 401 | api | Covered: `tests/api/user.spec.ts` — "after a password change the new password signs in and the old one returns 401" | high |
| Current user | PUT /user | **A027** Sending the user's own current email is accepted (boundary) | api | Covered: `tests/api/user.spec.ts` — "a partial update with the user's own email changes only the fields sent" | low |
| Current user | PUT /user | **A028** A partial update leaves the other fields unchanged | api | Covered: `tests/api/user.spec.ts` — "a partial update with the user's own email changes only the fields sent" | low |
| Current user | PUT /user | **A029** 422 for null username, email or password | api | Covered: `tests/api/user.spec.ts` — "a blank or null username, email or password returns 422 and changes nothing" | low |
| Current user | Authorization | **A030** The `Bearer` scheme is accepted by the backend | api | Out of scope: the spec defines only `Token`; asserting the lenient behaviour would pin a quirk (K8) | low |
| Profiles | GET /profiles/:username | **A031** 200 for a visitor, `following` false | api | Covered: `tests/api/profiles.spec.ts` — "a visitor gets a profile with following false" | medium |
| Profiles | GET /profiles/:username | **A032** 404 for an unknown username | api | Covered: `tests/api/profiles.spec.ts` — "an unknown username returns 404" | medium |
| Profiles | POST /profiles/:username/follow | **A033** 200 and `following` true | api | Covered: `tests/api/follows.spec.ts` — "following a user marks their profile as followed" | high |
| Profiles | POST /profiles/:username/follow | **A034** 401 without a token | api | Covered: `tests/api/follows.spec.ts` — "following without a token returns 401" | medium |
| Profiles | POST /profiles/:username/follow | **A035** 404 for an unknown username | api | Covered: `tests/api/follows.spec.ts` — "following an unknown username returns 404" | medium |
| Profiles | POST /profiles/:username/follow | **A036** Following twice stays followed with 200 (idempotent, boundary) | api | Covered: `tests/api/follows.spec.ts` — "following a user twice keeps them followed, and one unfollow ends it" | low |
| Profiles | POST /profiles/:username/follow | **A037** Following yourself | api | Out of scope: the backend accepts it (200); the spec is silent (K8), so it is not asserted | low |
| Profiles | DELETE /profiles/:username/follow | **A038** 200 and `following` false | api | Covered: `tests/api/follows.spec.ts` — "unfollowing a followed user marks their profile as not followed" | high |
| Profiles | DELETE /profiles/:username/follow | **A039** 401 without a token | api | Covered: `tests/api/follows.spec.ts` — "unfollowing without a token returns 401 and keeps the follow" | medium |
| Profiles | DELETE /profiles/:username/follow | **A040** 404 for an unknown username | api | Covered: `tests/api/follows.spec.ts` — "unfollowing an unknown username returns 404" | low |
| Profiles | DELETE /profiles/:username/follow | **A041** Unfollowing someone not followed returns 200 (boundary) | api | Covered: `tests/api/follows.spec.ts` — "unfollowing a user who is not followed returns 200 with following false" | low |
| Articles | POST /articles | **A042** 201 with the article, its author and its tags | api | Covered: `tests/api/articles.spec.ts` — "creating an article returns 201 with the article, its author and its tags" | high |
| Articles | POST /articles | **A043** Two articles with the same title get different slugs | api | Covered: `tests/api/articles.spec.ts` — "two articles with the same title get different slugs" | medium |
| Articles | POST /articles | **A044** The slug is the title in lower case with hyphens | api | Covered: `tests/api/articles.spec.ts` — "an article without a tagList gets an empty tag list and a slug made from its title" | low |
| Articles | POST /articles | **A045** Without a `tagList` the article has an empty tag list | api | Covered: `tests/api/articles.spec.ts` — "an article without a tagList gets an empty tag list and a slug made from its title" | medium |
| Articles | POST /articles | **A046** A tag repeated in `tagList` is stored once | api | Covered: `tests/api/articles.spec.ts` — "a tag repeated in the tagList is stored once" | low |
| Articles | POST /articles | **A047** 422 for blank title, description and body, naming each field | api | Covered: `tests/api/articles.spec.ts` — "a blank title, description and body return 422 naming each field" | medium |
| Articles | POST /articles | **A048** 422 for a whitespace-only title (boundary) | api | Covered: `tests/api/articles.spec.ts` — "a blank title, description and body return 422 naming each field" | low |
| Articles | POST /articles | **A049** 422 when the `article` object is missing | api | Covered: `tests/api/articles.spec.ts` — "creating an article without the article object returns 422" | low |
| Articles | POST /articles | **A050** 401 without a token | api | Covered: `tests/api/articles.spec.ts` — "creating an article without a token returns 401 and creates nothing" | medium |
| Articles | GET /articles/:slug | **A051** 200 with the article | api | Covered: `tests/api/articles.spec.ts` — "an article is returned by its slug" | high |
| Articles | GET /articles/:slug | **A052** 404 for an unknown slug | api | Covered: `tests/api/articles.spec.ts` — "an unknown slug returns 404" | high |
| Articles | GET /articles/:slug | **A053** A signed-in reader sees `favorited` and the author's `following` from their own point of view (see K9) | api | Covered: `tests/api/articles.spec.ts` — "a signed-in reader sees favorited from their own view, and following false for a followed author (K9)" | medium |
| Articles | PUT /articles/:slug | **A054** The author updates the title and the article moves to a new slug | api | Covered: `tests/api/articles.spec.ts` — "the author updates an article and the new title gives it a new slug" | high |
| Articles | PUT /articles/:slug | **A055** A partial update (body only) keeps title, slug and description | api | Covered: `tests/api/articles.spec.ts` — "updating only the body keeps the title, slug and description" | medium |
| Articles | PUT /articles/:slug | **A056** A new `tagList` replaces the old tags | api | Covered: `tests/api/articles.spec.ts` — "a new tagList on update replaces the old tags" | medium |
| Articles | PUT /articles/:slug | **A057** 403 for another user, article unchanged | api | Covered: `tests/api/articles.spec.ts` — "updating another user's article returns 403 and leaves it unchanged" | high |
| Articles | PUT /articles/:slug | **A058** 401 without a token | api | Covered: `tests/api/articles.spec.ts` — "updating an article without a token returns 401 and leaves it unchanged" | medium |
| Articles | PUT /articles/:slug | **A059** 404 for an unknown slug | api | Covered: `tests/api/articles.spec.ts` — "updating an unknown slug returns 404" | medium |
| Articles | PUT /articles/:slug | **A060** Blank values in an update | api | Out of scope: the backend ignores them and returns 200; the spec is silent (K8), so it is not asserted | low |
| Articles | DELETE /articles/:slug | **A061** 204, then the article is not found | api | Covered: `tests/api/articles.spec.ts` — "the author deletes an article and it is then not found" | high |
| Articles | DELETE /articles/:slug | **A062** 403 for another user, article stays | api | Covered: `tests/api/articles.spec.ts` — "deleting another user's article returns 403 and leaves it in place" | high |
| Articles | DELETE /articles/:slug | **A063** 401 without a token | api | Covered: `tests/api/articles.spec.ts` — "deleting an article without a token returns 401 and leaves it in place" | medium |
| Articles | DELETE /articles/:slug | **A064** 404 for an unknown slug | api | Covered: `tests/api/articles.spec.ts` — "deleting an unknown slug, or an article a second time, returns 404" | medium |
| Articles | DELETE /articles/:slug | **A065** Deleting a second time returns 404 (boundary) | api | Covered: `tests/api/articles.spec.ts` — "deleting an unknown slug, or an article a second time, returns 404" | low |
| Articles | DELETE /articles/:slug | **A066** An article with comments and favorites is deleted with 204 and its comments endpoint then returns 404 | api | Covered: `tests/api/articles.spec.ts` — "an article with comments and favorites is deleted, and its comments are then not found" | medium |
| Articles list | GET /articles | **A067** The unfiltered list returns the newest article first with `articlesCount`, and list items carry no `body` | api | Covered: `tests/api/feed.spec.ts` — "the unfiltered global feed lists the newest article first, counts all and omits bodies" | medium |
| Articles list | GET /articles?author= | **A068** Only that author's articles, newest first | api | Covered: `tests/api/feed.spec.ts` — "the global feed lists an author's articles newest first" | high |
| Articles list | GET /articles?tag= | **A069** Only articles with that tag | api | Covered: `tests/api/tags.spec.ts` — "filtering the global feed by tag returns only the articles with that tag" | high |
| Articles list | GET /articles?favorited= | **A070** Only the articles the named user favorited | api | Covered: `tests/api/feed.spec.ts` — "the favorited filter lists only the articles the named user favorited" | high |
| Articles list | GET /articles?tag=&author= | **A071** Combined filters return the intersection | api | Covered: `tests/api/feed.spec.ts` — "the tag and author filters together return only the articles matching both" | medium |
| Articles list | GET /articles?author=, tag=, favorited= | **A072** An unknown author, tag or username returns 200 with an empty list and count 0, not 404 | api | Covered: `tests/api/feed.spec.ts` — "an unknown author, tag or favoriting user gives an empty list, not a 404" | medium |
| Articles list | GET /articles?limit=&offset= | **A073** `limit` and `offset` page through a tag, newest first | api | Covered: `tests/api/feed.spec.ts` — "limit and offset page through a tag, newest first" | high |
| Articles list | GET /articles | **A074** Default limit is 20: 21 articles under one tag return 20 and `articlesCount` 21 | api | Covered: `tests/api/feed.spec.ts` — "without a limit the global feed returns 20 articles and counts all 21" | medium |
| Articles list | GET /articles?offset= | **A075** An offset beyond the total returns an empty list and the unchanged `articlesCount` (boundary) | api | Covered: `tests/api/feed.spec.ts` — "an offset at or beyond the total gives an empty list and the unchanged count" | medium |
| Articles list | GET /articles?limit= | **A076** A non-numeric `limit` returns 422 | api | Covered: `tests/api/feed.spec.ts` — "a non-numeric limit returns 422 with an error on limit" | low |
| Articles list | GET /articles?limit= | **A077** `limit` of 0 or a negative number | api | Out of scope: below the spec minimum of 1 and the backend is lenient (K8); not asserted | low |
| Articles list | GET /articles | **A078** With a token, `favorited` is true for the articles the reader favorited | api | Covered: `tests/api/feed.spec.ts` — "a signed-in reader sees favorited true only on the articles they favorited" | medium |
| Articles list | GET /articles | **A079** An invalid token on this public endpoint | api | Out of scope: the spec text lists 401 but the backend ignores the token (K8); the pinned spec suite does not assert it | low |
| Your Feed | GET /articles/feed | **A080** Only the articles of followed authors | api | Covered: `tests/api/feed.spec.ts` — "Your Feed lists only the articles of followed authors" | high |
| Your Feed | GET /articles/feed | **A081** 401 without a token | api | Covered: `tests/api/feed.spec.ts` — "Your Feed without a token returns 401" | high |
| Your Feed | GET /articles/feed | **A082** A new user who follows nobody gets an empty list and count 0 | api | Covered: `tests/api/feed.spec.ts` — "Your Feed of a user who follows nobody is empty with a count of 0" | medium |
| Your Feed | GET /articles/feed | **A083** Newest first, with `limit` and `offset` paging | api | Covered: `tests/api/feed.spec.ts` — "Your Feed lists newest first and pages with limit and offset" | medium |
| Your Feed | GET /articles/feed | **A084** After unfollowing, the author's articles leave the feed | api | Covered: `tests/api/feed.spec.ts` — "after unfollowing an author, the author's articles leave Your Feed" | medium |
| Your Feed | GET /articles/feed | **A085** 401 with an invalid token | api | Covered: `tests/api/feed.spec.ts` — "Your Feed with an invalid token returns 401" | low |
| Favorites | POST /articles/:slug/favorite | **A086** 200, article favorited, count 1 | api | Covered: `tests/api/favorites.spec.ts` — "favoriting an article marks it favorited and counts the favorite" | high |
| Favorites | POST /articles/:slug/favorite | **A087** The count adds up across users | api | Covered: `tests/api/favorites.spec.ts` — "the favorites count adds up across users and drops when one unfavorites" | high |
| Favorites | POST /articles/:slug/favorite | **A088** 401 without a token | api | Covered: `tests/api/favorites.spec.ts` — "favoriting without a token returns 401 and counts nothing" | medium |
| Favorites | POST /articles/:slug/favorite | **A089** 404 for an unknown slug | api | Covered: `tests/api/favorites.spec.ts` — "favoriting an unknown slug returns 404" | medium |
| Favorites | POST /articles/:slug/favorite | **A090** Favoriting twice leaves the count at 1 (boundary) | api | Covered: `tests/api/favorites.spec.ts` — "favoriting the same article twice leaves the count at 1" | medium |
| Favorites | DELETE /articles/:slug/favorite | **A091** 200, article not favorited, count lower | api | Covered: `tests/api/favorites.spec.ts` — "unfavoriting an article is reflected when the user reads it again" | high |
| Favorites | DELETE /articles/:slug/favorite | **A092** 401 without a token | api | Covered: `tests/api/favorites.spec.ts` — "unfavoriting without a token returns 401 and keeps the favorite" | medium |
| Favorites | DELETE /articles/:slug/favorite | **A093** 404 for an unknown slug | api | Covered: `tests/api/favorites.spec.ts` — "unfavoriting an unknown slug returns 404" | low |
| Favorites | DELETE /articles/:slug/favorite | **A094** Unfavoriting an article not favorited keeps the count at 0 (boundary) | api | Covered: `tests/api/favorites.spec.ts` — "unfavoriting an article never favorited returns 200 and keeps the count at 0" | low |
| Comments | POST /articles/:slug/comments | **A095** 201 with the comment and its author | api | Covered: `tests/api/comments.spec.ts` — "adding a comment returns 201 with the comment and its author" | high |
| Comments | POST /articles/:slug/comments | **A096** 401 without a token | api | Covered: `tests/api/comments.spec.ts` — "adding a comment without a token returns 401 and adds nothing" | medium |
| Comments | POST /articles/:slug/comments | **A097** 422 for a blank or whitespace-only body | api | Covered: `tests/api/comments.spec.ts` — "a blank or whitespace-only comment body returns 422 and adds nothing" | medium |
| Comments | POST /articles/:slug/comments | **A098** 404 for an unknown article | api | Covered: `tests/api/comments.spec.ts` — "adding a comment to an unknown article returns 404" | medium |
| Comments | GET /articles/:slug/comments | **A099** The comments added to an article are listed | api | Covered: `tests/api/comments.spec.ts` — "an article's comments list the comments added to it" | high |
| Comments | GET /articles/:slug/comments | **A100** An article without comments returns an empty list; the list is oldest first (K5) | api | Covered: `tests/api/comments.spec.ts` — "an article without comments lists none, and comments are listed oldest first" | low |
| Comments | GET /articles/:slug/comments | **A101** 404 for an unknown article | api | Covered: `tests/api/comments.spec.ts` — "listing the comments of an unknown article returns 404" | low |
| Comments | DELETE /articles/:slug/comments/:id | **A102** 204, the comment is no longer listed | api | Covered: `tests/api/comments.spec.ts` — "the author deletes a comment and it is no longer listed" | high |
| Comments | DELETE /articles/:slug/comments/:id | **A103** 403 for another user, comment stays | api | Covered: `tests/api/comments.spec.ts` — "deleting another user's comment returns 403 and leaves it listed" | high |
| Comments | DELETE /articles/:slug/comments/:id | **A104** 403 for the article's author on someone else's comment (only the comment's author may delete) | api | Covered: `tests/api/comments.spec.ts` — "only a comment's author may delete it, not the article's author" | medium |
| Comments | DELETE /articles/:slug/comments/:id | **A105** 401 without a token | api | Covered: `tests/api/comments.spec.ts` — "deleting a comment without a token returns 401 and leaves it listed" | medium |
| Comments | DELETE /articles/:slug/comments/:id | **A106** 404 for an unknown comment id on an existing article | api | Covered: `tests/api/comments.spec.ts` — "deleting an unknown comment id, or one from another article, returns 404" | medium |
| Comments | DELETE /articles/:slug/comments/:id | **A107** 404 for an unknown article | api | Covered: `tests/api/comments.spec.ts` — "deleting a comment of an unknown article returns 404" | low |
| Comments | DELETE /articles/:slug/comments/:id | **A108** 404 for a comment id that belongs to another article | api | Covered: `tests/api/comments.spec.ts` — "deleting an unknown comment id, or one from another article, returns 404" | low |
| Comments | DELETE /articles/:slug/comments/:id | **A109** 422 for a non-numeric id | api | Covered: `tests/api/comments.spec.ts` — "deleting a comment with a non-numeric id returns 422" | low |
| Tags | GET /tags | **A110** 200 with a list of tags, no token needed | api | Covered: `tests/api/tags.spec.ts` — "tags endpoint returns 200 with a list of tags" | high |
| Tags | GET /tags | **A111** A new article's tags are listed | api | Covered: `tests/api/tags.spec.ts` — "the tag list includes a new article's tags" | high |
| Tags | GET /tags | **A112** A tag used by two articles is listed once | api | Covered: `tests/api/tags.spec.ts` — "a tag used by two articles is listed once" | medium |
| Tags | GET /tags | **A113** The order of the tag list, and the order of an article's own tags | api | Out of scope: the spec does not define either; the API does not keep entry order (K7) | low |
| Cross-cutting | Unknown path | **A114** A path the API does not define returns 404 | api | Covered: `tests/api/unknown-path.spec.ts` — "a path the API does not define returns 404" | low |

## Summary

### UI rows by area

| Area | Covered | Gap | Out of scope | Rows | Estimated new tests |
| --- | ---: | ---: | ---: | ---: | ---: |
| Home | 21 | 0 | 2 | 23 | 0 |
| Register | 7 | 0 | 2 | 9 | 0 |
| Login | 7 | 0 | 2 | 9 | 0 |
| Settings | 14 | 0 | 0 | 14 | 0 |
| Editor, new article | 9 | 0 | 1 | 10 | 0 |
| Editor, edit article | 7 | 0 | 1 | 8 | 0 |
| Article page | 20 | 0 | 0 | 20 | 0 |
| Profile | 11 | 0 | 0 | 11 | 0 |
| Header and navigation | 6 | 0 | 2 | 8 | 0 |
| Unknown routes | 1 | 0 | 0 | 1 | 0 |
| **Total** | **103** | **0** | **10** | **113** | **0** |

### API rows by area

| Area | Covered | Gap | Out of scope | Rows | Estimated new tests |
| --- | ---: | ---: | ---: | ---: | ---: |
| Register | 8 | 0 | 1 | 9 | 0 |
| Login | 5 | 0 | 0 | 5 | 0 |
| Current user | 15 | 0 | 1 | 16 | 0 |
| Profiles | 10 | 0 | 1 | 11 | 0 |
| Articles | 24 | 0 | 1 | 25 | 0 |
| Articles list | 11 | 0 | 2 | 13 | 0 |
| Your Feed | 6 | 0 | 0 | 6 | 0 |
| Favorites | 9 | 0 | 0 | 9 | 0 |
| Comments | 15 | 0 | 0 | 15 | 0 |
| Tags | 3 | 0 | 1 | 4 | 0 |
| Cross-cutting | 1 | 0 | 0 | 1 | 0 |
| **Total** | **107** | **0** | **7** | **114** | **0** |

### New tests needed

The estimate is one test per gap row, minus the 0 gap rows that share a test with another row (marked "same test as" in the tables). A row that checks several requests of the same endpoint counts once.

- **UI and hybrid:** none left: every UI row is covered or out of scope.
- **API:** none left: every API row is covered or out of scope.
- **Total:** none left: the suite has 197 tests (plus the 3 smoke tests).

### Proposed tickets

Each ticket is one pull request of at most about 10 tests, API and UI separated, ordered by priority: the tickets with the most high-priority rows come first. The last ticket re-measured the CI values and the worker count (see "CI values" in [setup-and-maintenance.md](setup-and-maintenance.md)), because the suite had grown by 208 percent, from 64 tests (run 50852438531) to 197 (run 51120885794).

| # | Layer | Suggested title | New tests | High / medium / low rows | Rows |
| ---: | --- | --- | ---: | --- | --- |
| 1 | UI (4 hybrid) | Add UI and hybrid coverage: article editor tags and edit mode | 10 | 4 / 5 / 1 | U060, U061, U062, U063, U064, U066, U068, U069, U070, U071 |
| 2 | UI (8 hybrid) | Add hybrid coverage: Markdown rendering, visitor and author views and comment rules on the article page | 8 | 3 / 4 / 1 | U075, U076, U077, U081, U089, U090, U091, U092 |
| 3 | UI (4 hybrid) | Add UI and hybrid coverage: profile tabs, empty states and follow controls | 8 | 2 / 3 / 3 | U094, U095, U096, U097, U098, U100, U101, U103 |
| 4 | UI | Add UI coverage: sign-in and sign-up form rules and redirects for signed-in users | 9 | 2 / 4 / 3 | U028, U030, U031, U032, U036, U037, U039, U040, U041 |
| 5 | API | Add API coverage: article list filters, paging and viewer flags | 8 | 1 / 6 / 1 | A067, A070, A071, A072, A074, A075, A076, A078 |
| 6 | API | Add API coverage: current-user update rules (username, email, password) | 7 | 1 / 5 / 3 | A021, A022, A023, A024, A025, A026, A027, A028, A029 |
| 7 | UI (3 hybrid) | Add UI and hybrid coverage: settings form, empty password and server errors | 6 | 1 / 4 / 3 | U042, U045, U046, U047, U049, U050, U051, U053 |
| 8 | UI (8 hybrid) | Add hybrid coverage: favorite and follow from cards and the article page, card content and links | 8 | 1 / 7 / 0 | U004, U005, U006, U007, U079, U080, U086, U087 |
| 9 | API | Add API coverage: article create and update rules | 8 | 0 / 6 / 4 | A044, A045, A046, A047, A048, A049, A050, A053, A055, A056 |
| 10 | UI (5 hybrid) | Add UI and hybrid coverage: home feed empty states, deep links and pagination | 10 | 0 / 5 / 6 | U001, U002, U009, U011, U012, U016, U017, U018, U021, U022, U023 |
| 11 | API | Add API coverage: Your Feed and favorites rules | 10 | 0 / 7 / 3 | A082, A083, A084, A085, A088, A089, A090, A092, A093, A094 |
| 12 | API | Add API coverage: comment rules | 10 | 0 / 6 / 5 | A096, A097, A098, A100, A101, A104, A105, A106, A107, A108, A109 |
| 13 | API | Add API coverage: article update and delete 401 and 404, delete cascade, tags and unknown API path | 7 | 0 / 6 / 2 | A058, A059, A063, A064, A065, A066, A112, A114 |
| 14 | API | Add API coverage: profiles and follows | 8 | 0 / 5 / 3 | A031, A032, A034, A035, A036, A039, A040, A041 |
| 15 | UI | Add UI coverage: header, footer, auth-unavailable state and the pinned known-bug pages (K2, K3, K4) | 10 | 0 / 4 / 6 | U072, U093, U104, U105, U106, U107, U108, U109, U110, U113 |
| 16 | API | Add API coverage: register and login validation | 6 | 0 / 4 / 2 | A005, A006, A007, A008, A013, A014 |
| 17 | CI | Re-measure the CI values and the worker count after the coverage work | 0 | n/a | n/a |
