import { expect, test } from '../../src/fixtures';
import { uniqueNewUser } from '../../src/data/users';
import type { ErrorsEnvelope, ProfileEnvelope } from '../../src/types/api';

test('a visitor gets a profile with following false', async ({ api, anonymousApi, testUser }) => {
  const bio = 'A bio for the visitor to read';
  expect((await api.users.update({ bio })).status()).toBe(200);

  const response = await anonymousApi.profiles.get(testUser.username);

  expect(response.status()).toBe(200);
  expect((await response.json()) as ProfileEnvelope).toEqual({
    profile: { username: testUser.username, bio, image: null, following: false },
  });
});

test('an unknown username returns 404', async ({ anonymousApi }) => {
  const response = await anonymousApi.profiles.get(uniqueNewUser().username);

  expect(response.status()).toBe(404);
  expect(((await response.json()) as ErrorsEnvelope).errors).toEqual({ profile: ['not found'] });
});
