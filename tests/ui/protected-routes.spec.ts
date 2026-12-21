import { expect, test } from '../../src/fixtures';

const protectedRoutes = [
  { name: 'settings', path: '/settings' },
  { name: 'the new-article editor', path: '/editor' },
  { name: 'Your Feed', path: '/?feed=following' },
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
