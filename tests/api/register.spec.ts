import { expect, test } from '../../src/fixtures';
import { uniqueNewUser } from '../../src/data/users';
import type { ErrorsEnvelope, UserEnvelope } from '../../src/types/api';

test('registering a new user returns 201 with the user and a token', async ({ anonymousApi }) => {
  const newUser = uniqueNewUser();

  const response = await anonymousApi.users.register(newUser);

  expect(response.status()).toBe(201);
  const { user } = (await response.json()) as UserEnvelope;
  expect(user.username).toBe(newUser.username);
  expect(user.email).toBe(newUser.email);
  expect(user.token).toBeTruthy();
});

test('registering with an email already taken returns 409', async ({ anonymousApi, testUser }) => {
  const response = await anonymousApi.users.register({ ...uniqueNewUser(), email: testUser.email });

  expect(response.status()).toBe(409);
  const body = (await response.json()) as ErrorsEnvelope;
  expect(body.errors).toEqual({ email: ['has already been taken'] });
});

test('registering with a username already taken returns 409', async ({
  anonymousApi,
  testUser,
}) => {
  const response = await anonymousApi.users.register({
    ...uniqueNewUser(),
    username: testUser.username,
  });

  expect(response.status()).toBe(409);
  const body = (await response.json()) as ErrorsEnvelope;
  expect(body.errors).toEqual({ username: ['has already been taken'] });
});

test('registering with blank fields returns 422 naming each field', async ({ anonymousApi }) => {
  const response = await anonymousApi.users.register({ username: '', email: '', password: '' });

  expect(response.status()).toBe(422);
  const body = (await response.json()) as ErrorsEnvelope;
  expect(body.errors.username).toContain("can't be blank");
  expect(body.errors.email).toContain("can't be blank");
  expect(body.errors.password).toContain("can't be blank");
});
