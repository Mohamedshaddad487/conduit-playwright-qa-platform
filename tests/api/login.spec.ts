import { expect, test } from '../../src/fixtures';
import type { UserEnvelope } from '../../src/types/api';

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
