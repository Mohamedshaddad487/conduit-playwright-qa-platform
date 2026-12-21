import type { Locator, Page } from '@playwright/test';
import type { LoginCredentials } from '../types/api';

/** The sign-in form. Locators and actions only; assertions stay in the tests. */
export class LoginPage {
  private readonly email: Locator;
  private readonly password: Locator;
  private readonly submit: Locator;

  constructor(private readonly page: Page) {
    this.email = page.getByPlaceholder('Email');
    this.password = page.getByPlaceholder('Password');
    this.submit = page.getByRole('button', { name: 'Sign in' });
  }

  async goto(): Promise<void> {
    await this.page.goto('/login');
  }

  async login(credentials: LoginCredentials): Promise<void> {
    await this.email.fill(credentials.email);
    await this.password.fill(credentials.password);
    await this.submit.click();
  }

  /** The server's validation errors shown above the form, for example "credentials invalid". */
  errors(): Locator {
    return this.page.getByRole('list').filter({ hasText: /invalid|required|taken/i });
  }
}
