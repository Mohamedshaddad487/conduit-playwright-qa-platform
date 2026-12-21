import { expect, test } from '../../src/fixtures';
import { uniqueNewUser } from '../../src/data/users';

test('a bio saved in settings is shown on the user profile', async ({
  authenticatedPage,
  settingsPage,
  profilePage,
  testUser,
}) => {
  const bio = 'A bio written in the settings test';
  await settingsPage.goto();
  // The form fills itself from the current user; wait for it before editing.
  await expect(settingsPage.username).toHaveValue(testUser.username);

  await settingsPage.update({ bio });

  await expect(authenticatedPage).toHaveURL(`/profile/${testUser.username}`);
  await expect(profilePage.username).toHaveText(testUser.username);
  await expect(profilePage.bio).toHaveText(bio);
});

test('a username changed in settings is shown on the profile and in the header', async ({
  authenticatedPage,
  settingsPage,
  profilePage,
  header,
  testUser,
}) => {
  const { username } = uniqueNewUser();
  await settingsPage.goto();
  await expect(settingsPage.username).toHaveValue(testUser.username);

  await settingsPage.update({ username });

  await expect(authenticatedPage).toHaveURL(`/profile/${username}`);
  await expect(profilePage.username).toHaveText(username);
  await expect(header.profileLink(username)).toBeVisible();
});

test('logging out from settings signs the user out', async ({
  unauthenticatedPage,
  loginPage,
  settingsPage,
  header,
  testUser,
}) => {
  // Signed in through the form: the authenticatedPage token would come back on every navigation.
  await loginPage.goto();
  await loginPage.login(testUser);
  await expect(header.profileLink(testUser.username)).toBeVisible();
  await header.signedInLink().click();
  await expect(settingsPage.username).toHaveValue(testUser.username);

  await settingsPage.logout();

  await expect(unauthenticatedPage).toHaveURL('/');
  await expect(header.signInLink()).toBeVisible();
  await expect(header.profileLink(testUser.username)).toBeHidden();
});
