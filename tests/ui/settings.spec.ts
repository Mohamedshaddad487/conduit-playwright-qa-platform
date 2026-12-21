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

test('a password changed in settings is the one that signs the user in next time', async ({
  unauthenticatedPage,
  loginPage,
  settingsPage,
  header,
  testUser,
}) => {
  const { password } = uniqueNewUser();
  // Signed in through the form: the authenticatedPage token would come back on every navigation.
  await loginPage.goto();
  await loginPage.login(testUser);
  await header.signedInLink().click();
  await expect(settingsPage.username).toHaveValue(testUser.username);
  await settingsPage.update({ password });
  await expect(unauthenticatedPage).toHaveURL(`/profile/${testUser.username}`);
  await header.signedInLink().click();
  await settingsPage.logout();
  await expect(header.signInLink()).toBeVisible();

  await loginPage.goto();
  await loginPage.login({ email: testUser.email, password });

  await expect(unauthenticatedPage).toHaveURL('/');
  await expect(header.profileLink(testUser.username)).toBeVisible();
});

test('the settings form is filled with the current username, email, bio and image', async ({
  authenticatedPage,
  api,
  settingsPage,
  testUser,
}) => {
  const bio = `Bio of ${testUser.username}`;
  const image = `https://example.test/${testUser.username}.png`;
  expect((await api.users.update({ bio, image })).status()).toBe(200);

  await settingsPage.goto();

  await expect(authenticatedPage).toHaveURL('/settings');
  await expect(settingsPage.username).toHaveValue(testUser.username);
  await expect(settingsPage.email).toHaveValue(testUser.email);
  await expect(settingsPage.bio).toHaveValue(bio);
  await expect(settingsPage.image).toHaveValue(image);
});

test('an image URL saved in settings is the avatar in the header and on the profile, and a cleared bio leaves no bio text', async ({
  authenticatedPage,
  api,
  settingsPage,
  profilePage,
  header,
  testUser,
}) => {
  const image = `https://example.test/${testUser.username}.png`;
  expect((await api.users.update({ bio: `Bio of ${testUser.username}` })).status()).toBe(200);
  await settingsPage.goto();
  await expect(settingsPage.bio).toHaveValue(`Bio of ${testUser.username}`);

  await settingsPage.update({ image, bio: '' });

  await expect(authenticatedPage).toHaveURL(`/profile/${testUser.username}`);
  await expect(profilePage.username).toHaveText(testUser.username);
  await expect(profilePage.avatar).toHaveAttribute('src', image);
  await expect(header.profileImage(testUser.username)).toHaveAttribute('src', image);
  await expect(profilePage.bio).toBeEmpty();
});

test('after logging out, opening settings sends the visitor to the login page', async ({
  unauthenticatedPage,
  loginPage,
  settingsPage,
  header,
  testUser,
}) => {
  // Signed in through the form: the authenticatedPage token would come back on every navigation.
  await loginPage.goto();
  await loginPage.login(testUser);
  await header.signedInLink().click();
  await expect(settingsPage.username).toHaveValue(testUser.username);
  await settingsPage.logout();
  await expect(header.signInLink()).toBeVisible();

  await settingsPage.goto();

  await expect(unauthenticatedPage).toHaveURL('/login');
  await expect(header.signInLink()).toBeVisible();
});
