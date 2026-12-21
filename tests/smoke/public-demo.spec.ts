import { smokeCredentials } from '../../src/data/smoke-account';
import { expect, test } from '../../src/fixtures';

// Read-only against the public demo: no registration, no article, comment or profile writes.

test('the public demo home page loads', async ({ unauthenticatedPage, homePage }) => {
  await homePage.goto();

  await expect(unauthenticatedPage).toHaveURL('/');
  await expect(unauthenticatedPage.getByRole('navigation')).toBeVisible();
});

test('the global feed shows articles', async ({ homePage }) => {
  await homePage.goto();

  await expect(homePage.globalFeedTab()).toBeVisible();
  await expect(homePage.feedArticles().first()).toBeVisible();
});

test('the smoke account can sign in', async ({ unauthenticatedPage, loginPage, header }) => {
  const credentials = smokeCredentials();
  // Conditional skip is the point: a missing or empty credential must skip, never fail.
  // eslint-disable-next-line playwright/no-skipped-test
  test.skip(
    !credentials,
    'SMOKE_USER_EMAIL and SMOKE_USER_PASSWORD must both be set and non-empty',
  );

  await loginPage.goto();
  await loginPage.login(credentials!);

  await expect(unauthenticatedPage).toHaveURL('/');
  await expect(header.signedInLink()).toBeVisible();
});
