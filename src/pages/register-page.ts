import type { Locator, Page } from '@playwright/test';
import type { NewUser } from '../types/api';

/** The sign-up form. Locators and actions only; assertions stay in the tests. */
export class RegisterPage {
  private readonly username: Locator;
  private readonly email: Locator;
  private readonly password: Locator;
  private readonly submit: Locator;

  constructor(private readonly page: Page) {
    this.username = page.getByPlaceholder('Username');
    this.email = page.getByPlaceholder('Email');
    this.password = page.getByPlaceholder('Password');
    this.submit = page.getByRole('button', { name: 'Sign up' });
  }

  async goto(): Promise<void> {
    await this.page.goto('/register');
  }

  async register(user: NewUser): Promise<void> {
    await this.username.fill(user.username);
    await this.email.fill(user.email);
    await this.password.fill(user.password);
    await this.submit.click();
  }
}
