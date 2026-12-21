import { expect, storeToken, test } from '../../src/fixtures';

test(
  'a registered user can sign in and is on the home feed',
  { tag: '@critical' },
  async ({ unauthenticatedPage, loginPage, header, testUser }) => {
    await loginPage.goto();
    await loginPage.login(testUser);

    await expect(unauthenticatedPage).toHaveURL('/');
    await expect(header.profileLink(testUser.username)).toBeVisible();
    // Extra check only: the visible header above is the real assertion.
    await expect.poll(() => header.authState()).toBe('authenticated');
  },
);

test('signing in with a wrong password shows an error and stays on the form', async ({
  unauthenticatedPage,
  loginPage,
  header,
  testUser,
}) => {
  await loginPage.goto();
  await loginPage.login({ email: testUser.email, password: `wrong-${testUser.password}` });

  await expect(loginPage.errors()).toHaveText('credentials invalid');
  await expect(unauthenticatedPage).toHaveURL('/login');
  await expect(header.signInLink()).toBeVisible();
});

test('signing in with a malformed email shows that it is invalid without calling the API', async ({
  unauthenticatedPage,
  loginPage,
  testUser,
}) => {
  const loginRequests: string[] = [];
  unauthenticatedPage.on('request', (request) => {
    if (request.method() === 'POST' && new URL(request.url()).pathname === '/api/users/login') {
      loginRequests.push(request.url());
    }
  });
  await loginPage.goto();

  await loginPage.login({ email: 'not-an-email', password: testUser.password });

  await expect(loginPage.formErrors()).toHaveText('email is invalid');
  await expect(unauthenticatedPage).toHaveURL('/login');
  expect(loginRequests).toEqual([]);
});

test('the Sign in button is disabled until email and password are filled', async ({
  unauthenticatedPage,
  loginPage,
  testUser,
}) => {
  await loginPage.goto();
  await expect(unauthenticatedPage).toHaveURL('/login');
  await expect(loginPage.submitButton).toBeDisabled();

  await loginPage.fillForm({ email: testUser.email });
  await expect(loginPage.submitButton).toBeDisabled();
  await loginPage.fillForm({ password: testUser.password });

  await expect(loginPage.submitButton).toBeEnabled();
});

test('a signed-in user who opens the sign-in page is sent to the home page', async ({
  authenticatedPage,
  loginPage,
  header,
  testUser,
}) => {
  await loginPage.goto();

  await expect(authenticatedPage).toHaveURL('/');
  await expect(header.profileLink(testUser.username)).toBeVisible();
  await expect(loginPage.submitButton).toBeHidden();
});

test('"Need an account?" on the sign-in page opens the sign-up page', async ({
  unauthenticatedPage,
  loginPage,
  registerPage,
}) => {
  await loginPage.goto();

  await loginPage.needAccountLink.click();

  await expect(unauthenticatedPage).toHaveURL('/register');
  await expect(registerPage.submitButton).toBeVisible();
});

test('a stored token the API rejects signs the user out and a protected route opens the sign-in page', async ({
  unauthenticatedPage,
  header,
}) => {
  await storeToken(unauthenticatedPage, 'a-token-the-api-rejects');

  await unauthenticatedPage.goto('/settings');

  await expect(unauthenticatedPage).toHaveURL('/login');
  await expect(header.signInLink()).toBeVisible();
  await expect(header.signedInLink()).toBeHidden();
  // Extra check only: the app has purged the session, not just hidden the signed-in header.
  await expect.poll(() => header.authState()).toBe('unauthenticated');
});
