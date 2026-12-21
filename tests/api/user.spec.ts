import { expect, test } from '../../src/fixtures';
import { uniqueNewUser } from '../../src/data/users';
import type { ErrorsEnvelope, UserEnvelope } from '../../src/types/api';

test('the current user is returned for a valid token', async ({ api, testUser }) => {
  const response = await api.users.current();

  expect(response.status()).toBe(200);
  const { user } = (await response.json()) as UserEnvelope;
  expect(user.username).toBe(testUser.username);
  expect(user.email).toBe(testUser.email);
  expect(user.token).toBeTruthy();
});

test('updating the bio and image is returned by the next current-user call', async ({ api }) => {
  const update = { bio: 'A bio written by the update test', image: 'https://example.test/me.png' };

  const response = await api.users.update(update);

  expect(response.status()).toBe(200);
  const updated = (await response.json()) as UserEnvelope;
  expect(updated.user).toMatchObject(update);
  const current = await api.users.current();
  expect(current.status()).toBe(200);
  const { user } = (await current.json()) as UserEnvelope;
  expect(user).toMatchObject(update);
});

test('updating the email to one already taken returns 409', async ({ api, anonymousApi }) => {
  const otherUser = uniqueNewUser();
  const other = await anonymousApi.users.register(otherUser);
  expect(other.status()).toBe(201);

  const response = await api.users.update({ email: otherUser.email });

  expect(response.status()).toBe(409);
  const body = (await response.json()) as ErrorsEnvelope;
  expect(body.errors).toEqual({ email: ['has already been taken'] });
});

test('the current user without a token returns 401', async ({ anonymousApi }) => {
  const response = await anonymousApi.users.current();

  expect(response.status()).toBe(401);
});

test('the current user with an invalid token returns 401', async ({ apiAs }) => {
  const invalidTokenApi = await apiAs('not-a-valid-token');

  const response = await invalidTokenApi.users.current();

  expect(response.status()).toBe(401);
});

test('updating the user without a token returns 401', async ({ anonymousApi }) => {
  const response = await anonymousApi.users.update({ bio: 'Should not be saved' });

  expect(response.status()).toBe(401);
});
