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

test('registering with a malformed email returns 422 "is invalid"', async ({ anonymousApi }) => {
  const newUser = uniqueNewUser();

  const response = await anonymousApi.users.register({ ...newUser, email: 'not-an-email' });

  expect(response.status()).toBe(422);
  expect(((await response.json()) as ErrorsEnvelope).errors).toEqual({ email: ['is invalid'] });
  // The rejected request created nothing, so the same username registers next.
  expect((await anonymousApi.users.register(newUser)).status()).toBe(201);
});

test('a password of 7 characters is rejected with 422 and one of exactly 8 is accepted', async ({
  anonymousApi,
}) => {
  const newUser = uniqueNewUser();

  const short = await anonymousApi.users.register({ ...newUser, password: 'seven77' });
  const exact = await anonymousApi.users.register({ ...newUser, password: 'eight888' });

  expect(short.status()).toBe(422);
  expect(((await short.json()) as ErrorsEnvelope).errors).toEqual({
    password: ['is too short (minimum is 8 characters)'],
  });
  // The rejected request created nothing, so the same username and email register next.
  expect(exact.status()).toBe(201);
  const login = await anonymousApi.users.login({ email: newUser.email, password: 'eight888' });
  expect(login.status()).toBe(200);
});

test('a username of 257 characters is rejected with 422 and one of 256 is accepted', async ({
  anonymousApi,
}) => {
  const newUser = uniqueNewUser();
  const username256 = newUser.username.padEnd(256, 'x');

  const tooLong = await anonymousApi.users.register({ ...newUser, username: `${username256}x` });
  const longest = await anonymousApi.users.register({ ...newUser, username: username256 });

  expect(tooLong.status()).toBe(422);
  const body = (await tooLong.json()) as ErrorsEnvelope;
  expect(Object.keys(body.errors)).toEqual(['username']);
  expect(longest.status()).toBe(201);
  expect(((await longest.json()) as UserEnvelope).user.username).toBe(username256);
});

test('registering without the user object or with malformed JSON returns 422', async ({
  anonymousApi,
}) => {
  for (const body of [{}, '{"user":']) {
    const response = await anonymousApi.users.registerRaw(body);

    expect(response.status(), JSON.stringify(body)).toBe(422);
    const { errors } = (await response.json()) as ErrorsEnvelope;
    expect(Object.keys(errors).length, JSON.stringify(body)).toBeGreaterThan(0);
  }
});
