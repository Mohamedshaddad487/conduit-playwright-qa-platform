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
