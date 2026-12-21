import { randomUUID } from 'node:crypto';
import { expect, test } from '../../src/fixtures';

test('a user opens their settings from their own profile', async ({
  authenticatedPage,
  profilePage,
  settingsPage,
  testUser,
}) => {
  await profilePage.goto(testUser.username);
  await expect(profilePage.username).toHaveText(testUser.username);

  await profilePage.editSettingsLink.click();

  await expect(authenticatedPage).toHaveURL('/settings');
  await expect(settingsPage.username).toHaveValue(testUser.username);
});

test('a visitor sees the username, bio and default avatar of a user without an image', async ({
  unauthenticatedPage,
  api,
  profilePage,
  testUser,
}) => {
  const bio = `Bio of ${testUser.username}`;
  expect((await api.users.update({ bio })).status()).toBe(200);

  await profilePage.goto(testUser.username);

  await expect(unauthenticatedPage).toHaveURL(`/profile/${testUser.username}`);
  await expect(profilePage.username).toHaveText(testUser.username);
  await expect(profilePage.bio).toHaveText(bio);
  await expect(profilePage.avatar).toHaveAttribute('src', '/assets/default-avatar.svg');
});

test('a user with no articles and no favorites sees the empty message on both tabs', async ({
  page,
  profilePage,
  testUser,
}) => {
  await profilePage.goto(testUser.username);
  await expect(profilePage.username).toHaveText(testUser.username);
  await expect(profilePage.emptyList).toBeVisible();
  await expect(profilePage.articles()).toHaveCount(0);

  // Both tabs show the same message, so wait for the favorites list itself before checking it.
  const favoritesLoaded = page.waitForResponse(
    (response) =>
      new URL(response.url()).pathname === '/api/articles' &&
      new URL(response.url()).searchParams.get('favorited') === testUser.username,
  );
  await profilePage.favoritedPostsTab.click();
  expect((await favoritesLoaded).status()).toBe(200);

  await expect(page).toHaveURL(`/profile/${testUser.username}/favorites`);
  await expect(profilePage.emptyList).toBeVisible();
  await expect(profilePage.articles()).toHaveCount(0);
});

test('a visitor who clicks Follow on a profile is sent to the login page', async ({
  unauthenticatedPage,
  profilePage,
  testUser,
}) => {
  await profilePage.goto(testUser.username);
  await expect(profilePage.username).toHaveText(testUser.username);

  await profilePage.followButton(testUser.username).click();

  await expect(unauthenticatedPage).toHaveURL('/login');
});

test("the user's own profile has no Follow button and another user's has Follow and no settings link", async ({
  authenticatedPage,
  profilePage,
  testUser,
  otherUser,
}) => {
  await profilePage.goto(testUser.username);
  await expect(profilePage.username).toHaveText(testUser.username);
  // The settings link shows once the page knows the profile is the user's own.
  await expect(profilePage.editSettingsLink).toBeVisible();
  await expect(profilePage.followButton(testUser.username)).toBeHidden();

  await profilePage.goto(otherUser.username);

  await expect(authenticatedPage).toHaveURL(`/profile/${otherUser.username}`);
  await expect(profilePage.username).toHaveText(otherUser.username);
  await expect(profilePage.followButton(otherUser.username)).toBeVisible();
  await expect(profilePage.editSettingsLink).toBeHidden();
});

test('an unknown username shows a blank profile page and no error', async ({
  page,
  profilePage,
  layout,
}) => {
  const username = `no_such_user_${randomUUID().slice(0, 8)}`;
  const profileLoaded = page.waitForResponse(
    (response) => new URL(response.url()).pathname === `/api/profiles/${username}`,
  );

  await profilePage.goto(username);

  expect((await profileLoaded).status()).toBe(404);
  // Known bug K3: the 404 body has no `errors` field the page can read, so the page renders an
  // empty error list and nothing else. This asserts what a user sees today; when the app shows a
  // not-found message this test fails, which is the signal to update it.
  // The empty list appears only once the app has handled the 404, so the checks below are final.
  await expect(profilePage.errors()).toHaveCount(1);
  await expect(profilePage.errors().getByRole('listitem')).toHaveCount(0);
  await expect(layout.routedPage).toBeEmpty();
  await expect(profilePage.username).toHaveCount(0);
  await expect(layout.footer).toBeVisible();
});
