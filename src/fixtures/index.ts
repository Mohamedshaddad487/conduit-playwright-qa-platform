import { test as base, expect } from '@playwright/test';
import type { APIRequestContext } from '@playwright/test';
import { TagsClient } from '../clients/tags-client';
import { UsersClient } from '../clients/users-client';
import { uniqueNewUser } from '../data/users';
import type { NewUser, UserEnvelope } from '../types/api';

export interface ApiClients {
  users: UsersClient;
  tags: TagsClient;
}

export interface TestUser extends NewUser {
  token: string;
}

function clientsFor(request: APIRequestContext): ApiClients {
  return { users: new UsersClient(request), tags: new TagsClient(request) };
}

interface Fixtures {
  apiURL: string;
  /** API clients with no Authorization header, for negative tests. */
  anonymousApi: ApiClients;
  /** A fresh user registered through the API for this test only. */
  testUser: TestUser;
  /** API clients sending the `Token` scheme for `testUser`. */
  api: ApiClients;
}

export const test = base.extend<Fixtures>({
  // Playwright requires a destructuring pattern as the first argument.
  // eslint-disable-next-line no-empty-pattern
  apiURL: async ({}, use, testInfo) => {
    const apiURL = testInfo.project.metadata.apiURL;
    if (typeof apiURL !== 'string') {
      throw new Error(`Project "${testInfo.project.name}" has no metadata.apiURL`);
    }
    await use(apiURL);
  },

  anonymousApi: async ({ playwright, apiURL }, use) => {
    const request = await playwright.request.newContext({ baseURL: apiURL });
    await use(clientsFor(request));
    await request.dispose();
  },

  testUser: async ({ anonymousApi }, use) => {
    const newUser = uniqueNewUser();
    const response = await anonymousApi.users.register(newUser);
    if (!response.ok()) {
      throw new Error(`Test user registration failed with status ${response.status()}`);
    }
    const { user } = (await response.json()) as UserEnvelope;
    await use({ ...newUser, token: user.token });
  },

  api: async ({ playwright, apiURL, testUser }, use) => {
    const request = await playwright.request.newContext({
      baseURL: apiURL,
      extraHTTPHeaders: { Authorization: `Token ${testUser.token}` },
    });
    await use(clientsFor(request));
    await request.dispose();
  },
});

export { expect };
