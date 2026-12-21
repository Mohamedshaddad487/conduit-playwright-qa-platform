import { expect, test } from '../../src/fixtures';

const protectedRoutes = [
  { name: 'settings', path: '/settings' },
  { name: 'the new-article editor', path: '/editor' },
  { name: 'Your Feed', path: '/?feed=following' },
  // The guard runs before the article is loaded, so any slug is redirected.
  { name: "an article's editor", path: '/editor/an-article-slug' },
];

for (const route of protectedRoutes) {
  test(`a visitor who opens ${route.name} is sent to the login page`, async ({
    unauthenticatedPage,
    header,
  }) => {
    await unauthenticatedPage.goto(route.path);

    await expect(unauthenticatedPage).toHaveURL('/login');
    await expect(header.signInLink()).toBeVisible();
  });
}
