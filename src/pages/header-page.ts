import type { Locator, Page } from '@playwright/test';

export type AuthState = 'authenticated' | 'unauthenticated' | 'unknown';

/** The site navigation bar. Locators and reads only; assertions stay in the tests. */
export class HeaderPage {
  constructor(private readonly page: Page) {}

  /** Every link in the nav bar, the logo included. */
  links(): Locator {
    return this.page.getByRole('navigation').getByRole('link');
  }

  /** The logo, a link to the home page. */
  logoLink(): Locator {
    return this.page.getByRole('navigation').getByRole('link', { name: 'Conduit' });
  }

  homeLink(): Locator {
    return this.page.getByRole('navigation').getByRole('link', { name: 'Home', exact: true });
  }

  /** The New Article link, shown only to a signed-in user; its name starts with an icon-font glyph. */
  newArticleLink(): Locator {
    return this.page.getByRole('navigation').getByRole('link', { name: /New Article$/ });
  }

  /** The Sign up link, shown only to a visitor who is not signed in. */
  signUpLink(): Locator {
    return this.page.getByRole('navigation').getByRole('link', { name: 'Sign up' });
  }

  /** The placeholder shown instead of the username while the current user cannot be loaded. */
  connecting(): Locator {
    return this.page.getByRole('navigation').getByText('Connecting...');
  }

  /** The signed-in user's link in the nav bar; it shows the username. */
  profileLink(username: string): Locator {
    return this.page.getByRole('navigation').getByRole('link', { name: username, exact: true });
  }

  /** The signed-in user's picture next to the username; the default avatar when there is no image. */
  profileImage(username: string): Locator {
    return this.profileLink(username).getByRole('img');
  }

  /** The Settings link, shown only to a signed-in user; use it when the username must not be known. */
  signedInLink(): Locator {
    return this.page.getByRole('navigation').getByRole('link', { name: 'Settings' });
  }

  /** The Sign in link, shown only to a visitor who is not signed in. */
  signInLink(): Locator {
    return this.page.getByRole('navigation').getByRole('link', { name: 'Sign in' });
  }

  /** The token the app has stored, read through the app's debug accessor; null when there is none. */
  storedToken(): Promise<string | null> {
    return this.page.evaluate(() => {
      const debug = (window as unknown as { __conduit_debug__?: { getToken(): string | null } })
        .__conduit_debug__;
      return debug?.getToken() ?? null;
    });
  }

  /**
   * The app's debug auth-state accessor. Use it only as an extra check or to wait for
   * bootstrap, never as the only assertion. Returns 'unknown' until the app has installed it.
   */
  authState(): Promise<AuthState> {
    return this.page.evaluate(() => {
      const debug = (window as unknown as { __conduit_debug__?: { getAuthState(): string } })
        .__conduit_debug__;
      return debug?.getAuthState() ?? 'unknown';
    }) as Promise<AuthState>;
  }
}
