import { expect, test } from '../../src/fixtures';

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
