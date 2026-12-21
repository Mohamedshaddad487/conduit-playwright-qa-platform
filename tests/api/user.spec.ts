import { expect, test } from '../../src/fixtures';
import type { ApiClients } from '../../src/fixtures';
import { uniqueNewUser } from '../../src/data/users';
import type {
  ErrorsEnvelope,
  NewUser,
  ProfileEnvelope,
  User,
  UserEnvelope,
} from '../../src/types/api';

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

/** Reads the current user through the API, for checks that an update did or did not happen. */
async function currentUser(users: ApiClients['users']): Promise<User> {
  const response = await users.current();
  expect(response.status()).toBe(200);
  return ((await response.json()) as UserEnvelope).user;
}

test('a new username is returned by the next current-user call and the profile moves to it', async ({
  api,
  anonymousApi,
  testUser,
}) => {
  const { username } = uniqueNewUser();

  const response = await api.users.update({ username });

  expect(response.status()).toBe(200);
  expect(((await response.json()) as UserEnvelope).user.username).toBe(username);
  expect(await currentUser(api.users)).toMatchObject({ username, email: testUser.email });
  const profile = await anonymousApi.profiles.get(username);
  expect(profile.status()).toBe(200);
  expect(((await profile.json()) as ProfileEnvelope).profile.username).toBe(username);
  expect((await anonymousApi.profiles.get(testUser.username)).status()).toBe(404);
});

test('updating the username to one already taken returns 409 and keeps the old one', async ({
  api,
  testUser,
  otherUser,
}) => {
  const response = await api.users.update({ username: otherUser.username });

  expect(response.status()).toBe(409);
  const body = (await response.json()) as ErrorsEnvelope;
  expect(body.errors).toEqual({ username: ['has already been taken'] });
  expect((await currentUser(api.users)).username).toBe(testUser.username);
});

test('a blank or null username, email or password returns 422 and changes nothing', async ({
  api,
  testUser,
}) => {
  const invalidUpdates: [keyof NewUser, string | null][] = [
    ['username', ''],
    ['email', ''],
    ['username', null],
    ['email', null],
    ['password', null],
  ];

  for (const [field, value] of invalidUpdates) {
    const response = await api.users.update({ [field]: value });

    const label = `${field}: ${JSON.stringify(value)}`;
    expect(response.status(), label).toBe(422);
    const body = (await response.json()) as ErrorsEnvelope;
    expect(Object.keys(body.errors), label).toEqual([field]);
    expect(body.errors[field], label).toContain("can't be blank");
  }
  expect(await currentUser(api.users)).toMatchObject({
    username: testUser.username,
    email: testUser.email,
  });
});

test('a malformed email returns 422 and keeps the old email', async ({ api, testUser }) => {
  const response = await api.users.update({ email: 'not-an-email' });

  expect(response.status()).toBe(422);
  const body = (await response.json()) as ErrorsEnvelope;
  expect(body.errors).toEqual({ email: ['is invalid'] });
  expect((await currentUser(api.users)).email).toBe(testUser.email);
});

test('a password shorter than 8 characters returns 422 and the old password still signs in', async ({
  api,
  anonymousApi,
  testUser,
}) => {
  const response = await api.users.update({ password: 'seven77' });

  expect(response.status()).toBe(422);
  const body = (await response.json()) as ErrorsEnvelope;
  expect(body.errors).toEqual({ password: ['is too short (minimum is 8 characters)'] });
  const login = await anonymousApi.users.login({
    email: testUser.email,
    password: testUser.password,
  });
  expect(login.status()).toBe(200);
});

test('after a password change the new password signs in and the old one returns 401', async ({
  api,
  anonymousApi,
  testUser,
}) => {
  const { password } = uniqueNewUser();

  const response = await api.users.update({ password });

  expect(response.status()).toBe(200);
  const withNew = await anonymousApi.users.login({ email: testUser.email, password });
  expect(withNew.status()).toBe(200);
  expect(((await withNew.json()) as UserEnvelope).user.username).toBe(testUser.username);
  const withOld = await anonymousApi.users.login({
    email: testUser.email,
    password: testUser.password,
  });
  expect(withOld.status()).toBe(401);
});

test("a partial update with the user's own email changes only the fields sent", async ({
  api,
  anonymousApi,
  testUser,
}) => {
  const bio = 'A bio set before the partial update';
  expect((await api.users.update({ bio })).status()).toBe(200);
  const image = 'https://example.test/partial.png';

  const response = await api.users.update({ email: testUser.email, image });

  expect(response.status()).toBe(200);
  const expected = { username: testUser.username, email: testUser.email, bio, image };
  expect(((await response.json()) as UserEnvelope).user).toMatchObject(expected);
  expect(await currentUser(api.users)).toMatchObject(expected);
  const login = await anonymousApi.users.login({
    email: testUser.email,
    password: testUser.password,
  });
  expect(login.status()).toBe(200);
});
