import { expect, test } from '../../src/fixtures';
import type { ApiClients } from '../../src/fixtures';
import type { Profile, ProfileEnvelope } from '../../src/types/api';

async function getProfile(api: ApiClients, username: string): Promise<Profile> {
  const response = await api.profiles.get(username);
  expect(response.status()).toBe(200);
  return ((await response.json()) as ProfileEnvelope).profile;
}

test('following a user marks their profile as followed', async ({ api, otherUser }) => {
  const response = await api.profiles.follow(otherUser.username);

  expect(response.status()).toBe(200);
  const { profile } = (await response.json()) as ProfileEnvelope;
  expect(profile).toMatchObject({ username: otherUser.username, following: true });
  expect((await getProfile(api, otherUser.username)).following).toBe(true);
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
  expect((await getProfile(api, otherUser.username)).following).toBe(false);
});
