import { expect, test } from '../../src/fixtures';
import type { ApiClients } from '../../src/fixtures';
import { uniqueNewUser } from '../../src/data/users';
import type { ErrorsEnvelope, Profile, ProfileEnvelope } from '../../src/types/api';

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

test('following without a token returns 401', async ({ anonymousApi, otherUser }) => {
  const response = await anonymousApi.profiles.follow(otherUser.username);

  expect(response.status()).toBe(401);
});

test('following an unknown username returns 404', async ({ api }) => {
  const response = await api.profiles.follow(uniqueNewUser().username);

  expect(response.status()).toBe(404);
  expect(((await response.json()) as ErrorsEnvelope).errors).toEqual({ profile: ['not found'] });
});

test('following a user twice keeps them followed, and one unfollow ends it', async ({
  api,
  otherUser,
}) => {
  expect((await api.profiles.follow(otherUser.username)).status()).toBe(200);

  const response = await api.profiles.follow(otherUser.username);

  expect(response.status()).toBe(200);
  const { profile } = (await response.json()) as ProfileEnvelope;
  expect(profile).toMatchObject({ username: otherUser.username, following: true });
  expect((await getProfile(api, otherUser.username)).following).toBe(true);
  // The follow was stored once: a single unfollow ends it.
  expect((await api.profiles.unfollow(otherUser.username)).status()).toBe(200);
  expect((await getProfile(api, otherUser.username)).following).toBe(false);
});

test('unfollowing without a token returns 401 and keeps the follow', async ({
  api,
  anonymousApi,
  otherUser,
}) => {
  expect((await api.profiles.follow(otherUser.username)).status()).toBe(200);

  const response = await anonymousApi.profiles.unfollow(otherUser.username);

  expect(response.status()).toBe(401);
  expect((await getProfile(api, otherUser.username)).following).toBe(true);
});

test('unfollowing an unknown username returns 404', async ({ api }) => {
  const response = await api.profiles.unfollow(uniqueNewUser().username);

  expect(response.status()).toBe(404);
  expect(((await response.json()) as ErrorsEnvelope).errors).toEqual({ profile: ['not found'] });
});

test('unfollowing a user who is not followed returns 200 with following false', async ({
  api,
  otherUser,
}) => {
  const response = await api.profiles.unfollow(otherUser.username);

  expect(response.status()).toBe(200);
  const { profile } = (await response.json()) as ProfileEnvelope;
  expect(profile).toMatchObject({ username: otherUser.username, following: false });
  expect((await getProfile(api, otherUser.username)).following).toBe(false);
});
