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
