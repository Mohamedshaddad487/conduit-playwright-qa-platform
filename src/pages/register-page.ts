import type { Locator, Page } from '@playwright/test';
import type { NewUser } from '../types/api';

/** The sign-up form. Locators and actions only; assertions stay in the tests. */
export class RegisterPage {
  private readonly username: Locator;
  private readonly email: Locator;
  private readonly password: Locator;
  /** The Sign up button; disabled until username, email and password are all filled. */
  readonly submitButton: Locator;
  /** The "Have an account?" link to the sign-in form. */
  readonly haveAccountLink: Locator;

  constructor(private readonly page: Page) {
    this.username = page.getByPlaceholder('Username');
    this.email = page.getByPlaceholder('Email');
    this.password = page.getByPlaceholder('Password');
    this.submitButton = page.getByRole('button', { name: 'Sign up' });
    this.haveAccountLink = page.getByRole('link', { name: 'Have an account?' });
  }

  async goto(): Promise<void> {
    await this.page.goto('/register');
  }

  async register(user: NewUser): Promise<void> {
    await this.fillForm(user);
    await this.submitButton.click();
  }

  /** Fills only the given fields, without submitting. */
  async fillForm(user: Partial<NewUser>): Promise<void> {
    const fields: [Locator, string | undefined][] = [
      [this.username, user.username],
      [this.email, user.email],
      [this.password, user.password],
    ];
    for (const [field, value] of fields) {
      if (value !== undefined) {
        await field.fill(value);
      }
    }
  }

  /** The server's validation errors shown above the form, for example "email has already been taken". */
  errors(): Locator {
    // The only list on the page without links: the nav bar lists hold links.
    return this.page.getByRole('list').filter({ hasNot: this.page.getByRole('link') });
  }
}
