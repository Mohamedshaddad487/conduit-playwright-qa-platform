import { expect, test } from '../../src/fixtures';
import type { ProfileEnvelope } from '../../src/types/api';

test('following a user marks their profile as followed', async ({ api, otherUser }) => {
  const response = await api.profiles.follow(otherUser.username);

  expect(response.status()).toBe(200);
  const { profile } = (await response.json()) as ProfileEnvelope;
  expect(profile).toMatchObject({ username: otherUser.username, following: true });
  const fetched = await api.profiles.get(otherUser.username);
  expect(fetched.status()).toBe(200);
  expect(((await fetched.json()) as ProfileEnvelope).profile.following).toBe(true);
});

test('unfollowing a followed user marks their profile as not followed', async ({
  api,
  otherUser,
}) => {
  expect((await api.profiles.follow(otherUser.username)).status()).toBe(200);

  const response = await api.profiles.unfollow(otherUser.username);

  expect(response.status()).toBe(200);
  const { profile } = (await response.json()) as ProfileEnvelope;
  expect(profile).toMatchObject({ username: otherUser.username, following: false });
  const fetched = await api.profiles.get(otherUser.username);
  expect(fetched.status()).toBe(200);
  expect(((await fetched.json()) as ProfileEnvelope).profile.following).toBe(false);
});
