import { test as base, expect } from '@playwright/test';
import type { APIRequestContext, Page } from '@playwright/test';
import { ArticlesClient } from '../clients/articles-client';
import { CommentsClient } from '../clients/comments-client';
import { ProfilesClient } from '../clients/profiles-client';
import { TagsClient } from '../clients/tags-client';
import { UsersClient } from '../clients/users-client';
import { uniqueNewUser } from '../data/users';
import { ArticlePage } from '../pages/article-page';
import { EditorPage } from '../pages/editor-page';
import { HeaderPage } from '../pages/header-page';
import { HomePage } from '../pages/home-page';
import { LayoutPage } from '../pages/layout-page';
import { LoginPage } from '../pages/login-page';
import { ProfilePage } from '../pages/profile-page';
import { RegisterPage } from '../pages/register-page';
import { SettingsPage } from '../pages/settings-page';
import type { NewUser, UserEnvelope } from '../types/api';

/** The localStorage key the Conduit frontend reads its token from (verified at the pin, issue #6). */
const TOKEN_STORAGE_KEY = 'jwtToken';

export interface ApiClients {
  articles: ArticlesClient;
  comments: CommentsClient;
  profiles: ProfilesClient;
  users: UsersClient;
  tags: TagsClient;
}

export interface TestUser extends NewUser {
  token: string;
}

/**
 * Stores a token where the frontend reads it, before any page of the context loads. Use it for a
 * token other than the test user's, for example one the API rejects; `authenticatedPage` uses it too.
 */
export async function storeToken(page: Page, token: string): Promise<void> {
  await page
    .context()
    .addInitScript(([key, value]) => window.localStorage.setItem(key, value), [
      TOKEN_STORAGE_KEY,
      token,
    ] as const);
}

function clientsFor(request: APIRequestContext): ApiClients {
  return {
    articles: new ArticlesClient(request),
    comments: new CommentsClient(request),
    profiles: new ProfilesClient(request),
    users: new UsersClient(request),
    tags: new TagsClient(request),
  };
}

async function registerTestUser(anonymousApi: ApiClients): Promise<TestUser> {
  const newUser = uniqueNewUser();
  const response = await anonymousApi.users.register(newUser);
  if (!response.ok()) {
    throw new Error(`Test user registration failed with status ${response.status()}`);
  }
  const { user } = (await response.json()) as UserEnvelope;
  return { ...newUser, token: user.token };
}

/**
 * Stands in for the Ionicons stylesheet, which `ui` and `hybrid` browsers cannot reach. Without it
 * the bare `<i>` icons have no size, so Playwright treats them as hidden and cannot click them. The
 * glyph is a private-use character like the real ones, so control names still start with one.
 */
const ICON_STUB_CSS = `
  [class^='ion-']::before, [class*=' ion-']::before {
    content: '\\f100';
    display: inline-block;
    width: 1em;
  }
`;

/** Options a test project sets under `use` in the Playwright config. */
export interface FixtureOptions {
  /** Gives icons a size without the external icon stylesheet; off by default, so not in `smoke`. */
  stubIconFont: boolean;
}

interface Fixtures {
  apiURL: string;
  /** API clients with no Authorization header, for negative tests. */
  anonymousApi: ApiClients;
  /** A fresh user registered through the API for this test only. */
  testUser: TestUser;
  /** A second fresh user, for tests about another user's data (for example a 403). */
  otherUser: TestUser;
  /** API clients sending the `Token` scheme for `otherUser`. */
  otherApi: ApiClients;
  /** API clients sending the `Token` scheme for `testUser`. */
  api: ApiClients;
  /**
   * Builds API clients sending the `Token` scheme with any token, for example a malformed one in
   * 401 tests. Their request contexts are disposed after the test.
   */
  apiAs: (token: string) => Promise<ApiClients>;
  /** Credentials for a user that does not exist yet, for tests that register through the form. */
  newUser: NewUser;
  /** A page with no stored token, for register, login and logout tests. */
  unauthenticatedPage: Page;
  /**
   * A page signed in as `testUser`: the token is set by an init script before any page loads.
   * Request it in the test next to the page-object fixtures; they share the same page.
   */
  authenticatedPage: Page;
  registerPage: RegisterPage;
  loginPage: LoginPage;
  editorPage: EditorPage;
  articlePage: ArticlePage;
  header: HeaderPage;
  homePage: HomePage;
  layout: LayoutPage;
  settingsPage: SettingsPage;
  profilePage: ProfilePage;
}

export const test = base.extend<Fixtures & FixtureOptions>({
  stubIconFont: [false, { option: true }],

  context: async ({ context, stubIconFont }, use) => {
    if (stubIconFont) {
      await context.addInitScript((css) => {
        const sheet = new CSSStyleSheet();
        sheet.replaceSync(css);
        document.adoptedStyleSheets.push(sheet);
      }, ICON_STUB_CSS);
    }
    await use(context);
  },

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
    await use(await registerTestUser(anonymousApi));
  },

  otherUser: async ({ anonymousApi }, use) => {
    await use(await registerTestUser(anonymousApi));
  },

  otherApi: async ({ apiAs, otherUser }, use) => {
    await use(await apiAs(otherUser.token));
  },

  apiAs: async ({ playwright, apiURL }, use) => {
    const contexts: APIRequestContext[] = [];
    await use(async (token) => {
      const request = await playwright.request.newContext({
        baseURL: apiURL,
        extraHTTPHeaders: { Authorization: `Token ${token}` },
      });
      contexts.push(request);
      return clientsFor(request);
    });
    await Promise.all(contexts.map((request) => request.dispose()));
  },

  api: async ({ apiAs, testUser }, use) => {
    await use(await apiAs(testUser.token));
  },

  // Playwright requires a destructuring pattern as the first argument.
  // eslint-disable-next-line no-empty-pattern
  newUser: async ({}, use) => {
    await use(uniqueNewUser());
  },

  unauthenticatedPage: async ({ page }, use) => {
    await use(page);
  },

  authenticatedPage: async ({ page, testUser }, use) => {
    await storeToken(page, testUser.token);
    await use(page);
  },

  registerPage: async ({ page }, use) => {
    await use(new RegisterPage(page));
  },

  loginPage: async ({ page }, use) => {
    await use(new LoginPage(page));
  },

  editorPage: async ({ page }, use) => {
    await use(new EditorPage(page));
  },

  articlePage: async ({ page }, use) => {
    await use(new ArticlePage(page));
  },

  header: async ({ page }, use) => {
    await use(new HeaderPage(page));
  },

  homePage: async ({ page }, use) => {
    await use(new HomePage(page));
  },

  layout: async ({ page }, use) => {
    await use(new LayoutPage(page));
  },

  settingsPage: async ({ page }, use) => {
    await use(new SettingsPage(page));
  },

  profilePage: async ({ page }, use) => {
    await use(new ProfilePage(page));
  },
});

export { expect };
