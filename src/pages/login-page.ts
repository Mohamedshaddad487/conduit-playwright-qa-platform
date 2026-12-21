import type { Locator, Page } from '@playwright/test';
import type { LoginCredentials } from '../types/api';

/** The sign-in form. Locators and actions only; assertions stay in the tests. */
export class LoginPage {
  private readonly email: Locator;
  private readonly password: Locator;
  /** The Sign in button; disabled until email and password are both filled. */
  readonly submitButton: Locator;
  /** The "Need an account?" link to the sign-up form. */
  readonly needAccountLink: Locator;

  constructor(private readonly page: Page) {
    this.email = page.getByPlaceholder('Email');
    this.password = page.getByPlaceholder('Password');
    this.submitButton = page.getByRole('button', { name: 'Sign in' });
    this.needAccountLink = page.getByRole('link', { name: 'Need an account?' });
  }

  async goto(): Promise<void> {
    await this.page.goto('/login');
  }

  async login(credentials: LoginCredentials): Promise<void> {
    await this.fillForm(credentials);
    await this.submitButton.click();
  }

  /** Fills only the given fields, without submitting. */
  async fillForm(credentials: Partial<LoginCredentials>): Promise<void> {
    const fields: [Locator, string | undefined][] = [
      [this.email, credentials.email],
      [this.password, credentials.password],
    ];
    for (const [field, value] of fields) {
      if (value !== undefined) {
        await field.fill(value);
      }
    }
  }

  /** The server's validation errors shown above the form, "credentials invalid" when the demo rejects the login. */
  errors(): Locator {
    return this.page.getByRole('list').filter({ hasText: /credentials invalid/i });
  }

  /** Every error shown above the form, for example "email is invalid". */
  formErrors(): Locator {
    // The only list on the page without links: the nav bar lists hold links.
    return this.page.getByRole('list').filter({ hasNot: this.page.getByRole('link') });
  }
}
