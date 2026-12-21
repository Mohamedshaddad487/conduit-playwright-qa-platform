import { expect, storeToken, test } from '../../src/fixtures';

test('a visitor sees Home, Sign in and Sign up in the header, and no New Article, Settings or username', async ({
  unauthenticatedPage,
  homePage,
  header,
}) => {
  await homePage.goto();

  await expect(unauthenticatedPage).toHaveURL('/');
  await expect(header.homeLink()).toBeVisible();
  await expect(header.signInLink()).toBeVisible();
  await expect(header.signUpLink()).toBeVisible();
  await expect(header.newArticleLink()).toBeHidden();
  await expect(header.signedInLink()).toBeHidden();
  // The logo and the three links above, so no username link either.
  await expect(header.links()).toHaveCount(4);
});

test('a signed-in user sees Home, New Article, Settings and their username in the header, and no Sign in or Sign up', async ({
  authenticatedPage,
  homePage,
  header,
  testUser,
}) => {
  await homePage.goto();

  await expect(authenticatedPage).toHaveURL('/');
  await expect(header.homeLink()).toBeVisible();
  await expect(header.newArticleLink()).toBeVisible();
  await expect(header.signedInLink()).toBeVisible();
  await expect(header.profileLink(testUser.username)).toBeVisible();
  await expect(header.signInLink()).toBeHidden();
  await expect(header.signUpLink()).toBeHidden();
});

test("a visitor's header links open the home, sign-in and sign-up pages", async ({
  unauthenticatedPage,
  loginPage,
  header,
}) => {
  await loginPage.goto();
  await header.logoLink().click();
  await expect(unauthenticatedPage).toHaveURL('/');

  await loginPage.goto();
  await header.homeLink().click();
  await expect(unauthenticatedPage).toHaveURL('/');

  await header.signInLink().click();
  await expect(unauthenticatedPage).toHaveURL('/login');

  await header.signUpLink().click();
  await expect(unauthenticatedPage).toHaveURL('/register');
});

test("a signed-in user's header links open the editor, settings, their profile and the home page", async ({
  authenticatedPage,
  homePage,
  header,
  testUser,
}) => {
  await homePage.goto();

  await header.newArticleLink().click();
  await expect(authenticatedPage).toHaveURL('/editor');

  await header.signedInLink().click();
  await expect(authenticatedPage).toHaveURL('/settings');

  await header.profileLink(testUser.username).click();
  await expect(authenticatedPage).toHaveURL(`/profile/${testUser.username}`);

  await header.homeLink().click();
  await expect(authenticatedPage).toHaveURL('/');
});

test('the footer shows the link to the RealWorld project and its logo opens the home page', async ({
  page,
  loginPage,
  layout,
}) => {
  await loginPage.goto();

  await expect(layout.footer).toContainText('An interactive learning project from');
  await expect(layout.footerAttributionLink).toHaveAttribute(
    'href',
    'https://github.com/gothinkster/realworld',
  );

  await layout.footerLogoLink.click();
  await expect(page).toHaveURL('/');
});

test('when the current user cannot be loaded because of a server error, the header shows Connecting... and the token is kept', async ({
  authenticatedPage,
  homePage,
  header,
  testUser,
}) => {
  // Answer every current-user request with a server error; the app keeps retrying in the background.
  await authenticatedPage.route('**/api/user', (route) =>
    route.request().method() === 'GET'
      ? route.fulfill({ status: 500, json: { errors: { server: ['unavailable'] } } })
      : route.fallback(),
  );

  await homePage.goto();

  await expect(header.connecting()).toBeVisible();
  await expect(header.signInLink()).toBeHidden();
  await expect(header.profileLink(testUser.username)).toBeHidden();
  expect(await header.storedToken()).toBe(testUser.token);
});

test('a path the app does not define shows only the header and the footer, signed out and signed in', async ({
  unauthenticatedPage,
  header,
  layout,
  testUser,
}) => {
  // Known bug K2: the app has no not-found route. The router fails, rewrites the URL to `/` and
  // renders no page. This asserts what a user sees today; when the app gets a not-found page this
  // test fails, which is the signal to update it.
  await unauthenticatedPage.goto('/no-such-page');
  // The URL changes once the failed navigation has finished, so no page can still be on its way.
  await expect(unauthenticatedPage).toHaveURL('/');
  await expect(header.signInLink()).toBeVisible();
  await expect(layout.footer).toBeVisible();
  await expect(layout.routedPage).toHaveCount(0);

  await storeToken(unauthenticatedPage, testUser.token);
  await unauthenticatedPage.goto('/no-such-page');
  await expect(unauthenticatedPage).toHaveURL('/');
  await expect(header.profileLink(testUser.username)).toBeVisible();
  await expect(layout.footer).toBeVisible();
  await expect(layout.routedPage).toHaveCount(0);
});
