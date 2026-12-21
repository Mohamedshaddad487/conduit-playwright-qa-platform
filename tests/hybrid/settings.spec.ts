import { expect, test } from '../../src/fixtures';
import { uniqueNewUser } from '../../src/data/users';
import type { UserEnvelope } from '../../src/types/api';

test('an email changed in settings signs in through the API and the old email no longer does', async ({
  authenticatedPage,
  anonymousApi,
  settingsPage,
  testUser,
}) => {
  const { email } = uniqueNewUser();
  await settingsPage.goto();
  await expect(settingsPage.email).toHaveValue(testUser.email);

  await settingsPage.update({ email });

  // The app opens the profile only after the API has saved the change.
  await expect(authenticatedPage).toHaveURL(`/profile/${testUser.username}`);
  const withNewEmail = await anonymousApi.users.login({ email, password: testUser.password });
  expect(withNewEmail.status()).toBe(200);
  const withOldEmail = await anonymousApi.users.login({
    email: testUser.email,
    password: testUser.password,
  });
  expect(withOldEmail.status()).toBe(401);
});

test('saving settings with an empty password field keeps the old password', async ({
  authenticatedPage,
  anonymousApi,
  settingsPage,
  testUser,
}) => {
  await settingsPage.goto();
  await expect(settingsPage.username).toHaveValue(testUser.username);

  await settingsPage.update({ bio: `Bio of ${testUser.username}` });

  await expect(authenticatedPage).toHaveURL(`/profile/${testUser.username}`);
  const response = await anonymousApi.users.login({
    email: testUser.email,
    password: testUser.password,
  });
  expect(response.status()).toBe(200);
});

test('an email or username taken by another user, or a malformed email, shows the server error and stays on settings', async ({
  authenticatedPage,
  api,
  settingsPage,
  testUser,
  otherUser,
}) => {
  await settingsPage.goto();
  await expect(settingsPage.username).toHaveValue(testUser.username);

  await settingsPage.update({ email: otherUser.email });
  await expect(settingsPage.errors()).toHaveText('email has already been taken');
  await expect(authenticatedPage).toHaveURL('/settings');

  await settingsPage.update({ email: testUser.email, username: otherUser.username });
  await expect(settingsPage.errors()).toHaveText('username has already been taken');
  await expect(authenticatedPage).toHaveURL('/settings');

  await settingsPage.update({ username: testUser.username, email: 'not-an-email' });
  await expect(settingsPage.errors()).toHaveText('email is invalid');
  await expect(authenticatedPage).toHaveURL('/settings');

  // None of the rejected changes was saved.
  const response = await api.users.current();
  expect(response.status()).toBe(200);
  const { user } = (await response.json()) as UserEnvelope;
  expect(user).toMatchObject({ username: testUser.username, email: testUser.email });
});
