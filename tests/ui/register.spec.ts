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
