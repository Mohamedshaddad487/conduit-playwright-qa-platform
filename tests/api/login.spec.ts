import { expect, test } from '../../src/fixtures';
import { uniqueNewUser } from '../../src/data/users';
import type { ErrorsEnvelope, UserEnvelope } from '../../src/types/api';

test('logging in with a registered test user returns 200 with a token', async ({
  anonymousApi,
  testUser,
}) => {
  const response = await anonymousApi.users.login({
    email: testUser.email,
    password: testUser.password,
  });

  expect(response.status()).toBe(200);
  const { user } = (await response.json()) as UserEnvelope;
  expect(user.email).toBe(testUser.email);
  expect(user.token).toBeTruthy();
});

test('logging in with a wrong password returns 401', async ({ anonymousApi, testUser }) => {
  const response = await anonymousApi.users.login({
    email: testUser.email,
    password: `wrong-${testUser.password}`,
  });

  expect(response.status()).toBe(401);
  const body = (await response.json()) as ErrorsEnvelope;
  expect(body.errors).toEqual({ credentials: ['invalid'] });
});

test('logging in with blank fields returns 422 naming each field', async ({ anonymousApi }) => {
  const response = await anonymousApi.users.login({ email: '', password: '' });

  expect(response.status()).toBe(422);
  const body = (await response.json()) as ErrorsEnvelope;
  expect(body.errors.email).toContain("can't be blank");
  expect(body.errors.password).toContain("can't be blank");
});

test('logging in with an email that is not registered returns 401 like a wrong password', async ({
  anonymousApi,
  testUser,
}) => {
  const unknown = uniqueNewUser();

  const response = await anonymousApi.users.login({
    email: unknown.email,
    password: unknown.password,
  });

  expect(response.status()).toBe(401);
  const wrongPassword = await anonymousApi.users.login({
    email: testUser.email,
    password: `wrong-${testUser.password}`,
  });
  expect(wrongPassword.status()).toBe(401);
  // The same body for both, so the API does not reveal which emails are registered.
  expect(await response.json()).toEqual(await wrongPassword.json());
  expect(((await response.json()) as ErrorsEnvelope).errors).toEqual({ credentials: ['invalid'] });
});

test('logging in with a malformed email returns 422', async ({ anonymousApi }) => {
  const response = await anonymousApi.users.login({
    email: 'not-an-email',
    password: uniqueNewUser().password,
  });

  expect(response.status()).toBe(422);
  expect(((await response.json()) as ErrorsEnvelope).errors).toEqual({ email: ['is invalid'] });
});
