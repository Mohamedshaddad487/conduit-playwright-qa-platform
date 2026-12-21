import { expect, test } from '../../src/fixtures';

test(
  'a visitor can register and is signed in on the home feed',
  { tag: '@critical' },
  async ({ unauthenticatedPage, registerPage, header, newUser }) => {
    await registerPage.goto();
    await registerPage.register(newUser);

    await expect(unauthenticatedPage).toHaveURL('/');
    await expect(header.profileLink(newUser.username)).toBeVisible();
    // Extra check only: the visible header above is the real assertion.
    await expect.poll(() => header.authState()).toBe('authenticated');
  },
);

test('a registered visitor stays signed in after reloading the page', async ({
  unauthenticatedPage,
  registerPage,
  header,
  newUser,
}) => {
  await registerPage.goto();
  await registerPage.register(newUser);
  await expect(header.profileLink(newUser.username)).toBeVisible();

  await unauthenticatedPage.reload();

  await expect(header.profileLink(newUser.username)).toBeVisible();
  await expect(header.signInLink()).toBeHidden();
});

test('registering with an email already taken shows an error and stays on the form', async ({
  unauthenticatedPage,
  registerPage,
  header,
  newUser,
  testUser,
}) => {
  await registerPage.goto();
  await registerPage.register({ ...newUser, email: testUser.email });

  await expect(registerPage.errors()).toHaveText('email has already been taken');
  await expect(unauthenticatedPage).toHaveURL('/register');
  await expect(header.signInLink()).toBeVisible();
});

test('registering with a malformed email shows that it is invalid without calling the API', async ({
  unauthenticatedPage,
  registerPage,
  newUser,
}) => {
  const registerRequests: string[] = [];
  unauthenticatedPage.on('request', (request) => {
    if (request.method() === 'POST' && new URL(request.url()).pathname === '/api/users') {
      registerRequests.push(request.url());
    }
  });
  await registerPage.goto();

  await registerPage.register({ ...newUser, email: 'not-an-email' });

  await expect(registerPage.errors()).toHaveText('email is invalid');
  await expect(unauthenticatedPage).toHaveURL('/register');
  expect(registerRequests).toEqual([]);
});

test('the Sign up button is disabled until username, email and password are all filled', async ({
  unauthenticatedPage,
  registerPage,
  newUser,
}) => {
  await registerPage.goto();
  await expect(unauthenticatedPage).toHaveURL('/register');
  await expect(registerPage.submitButton).toBeDisabled();

  await registerPage.fillForm({ username: newUser.username });
  await expect(registerPage.submitButton).toBeDisabled();
  await registerPage.fillForm({ email: newUser.email });
  await expect(registerPage.submitButton).toBeDisabled();
  await registerPage.fillForm({ password: newUser.password });

  await expect(registerPage.submitButton).toBeEnabled();
});

test('a signed-in user who opens the sign-up page is sent to the home page', async ({
  authenticatedPage,
  registerPage,
  header,
  testUser,
}) => {
  await registerPage.goto();

  await expect(authenticatedPage).toHaveURL('/');
  await expect(header.profileLink(testUser.username)).toBeVisible();
  await expect(registerPage.submitButton).toBeHidden();
});

test('"Have an account?" on the sign-up page opens the sign-in page', async ({
  unauthenticatedPage,
  registerPage,
  loginPage,
}) => {
  await registerPage.goto();

  await registerPage.haveAccountLink.click();

  await expect(unauthenticatedPage).toHaveURL('/login');
  await expect(loginPage.submitButton).toBeVisible();
});
