import type { Locator, Page } from '@playwright/test';
import type { UserUpdate } from '../types/api';

/** The user settings form. Locators and actions only; assertions stay in the tests. */
export class SettingsPage {
  readonly image: Locator;
  readonly username: Locator;
  readonly bio: Locator;
  readonly email: Locator;
  private readonly newPassword: Locator;
  private readonly updateButton: Locator;
  private readonly logoutButton: Locator;

  constructor(private readonly page: Page) {
    this.image = page.getByPlaceholder('URL of profile picture');
    this.username = page.getByPlaceholder('Username');
    this.bio = page.getByPlaceholder('Short bio about you');
    this.email = page.getByPlaceholder('Email');
    this.newPassword = page.getByPlaceholder('New Password');
    this.updateButton = page.getByRole('button', { name: 'Update Settings' });
    this.logoutButton = page.getByRole('button', { name: 'Or click here to logout.' });
  }

  async goto(): Promise<void> {
    await this.page.goto('/settings');
  }

  /**
   * Fills only the given fields and submits. The form fills itself from the current user after it
   * loads, so wait for a known value (for example the username) before calling this.
   */
  async update(changes: UserUpdate): Promise<void> {
    const fields: [Locator, string | undefined][] = [
      [this.image, changes.image],
      [this.username, changes.username],
      [this.bio, changes.bio],
      [this.email, changes.email],
      [this.newPassword, changes.password],
    ];
    for (const [field, value] of fields) {
      if (value !== undefined) {
        await field.fill(value);
      }
    }
    await this.updateButton.click();
  }

  async logout(): Promise<void> {
    await this.logoutButton.click();
  }

  /** The server's errors shown above the form, for example "email has already been taken". */
  errors(): Locator {
    // The only list on the page without links: the nav bar lists hold links.
    return this.page.getByRole('list').filter({ hasNot: this.page.getByRole('link') });
  }
}
