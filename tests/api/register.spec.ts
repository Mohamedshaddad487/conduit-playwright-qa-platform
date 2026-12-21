import { expect, test } from '../../src/fixtures';
import { uniqueNewUser } from '../../src/data/users';
import type { UserEnvelope } from '../../src/types/api';

test('registering a new user returns 201 with the user and a token', async ({ anonymousApi }) => {
  const newUser = uniqueNewUser();

  const response = await anonymousApi.users.register(newUser);

  expect(response.status()).toBe(201);
  const { user } = (await response.json()) as UserEnvelope;
  expect(user.username).toBe(newUser.username);
  expect(user.email).toBe(newUser.email);
  expect(user.token).toBeTruthy();
});
