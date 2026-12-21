import type { Locator, Page } from '@playwright/test';

/** A user's profile page. Locators and actions only; assertions stay in the tests. */
export class ProfilePage {
  readonly username: Locator;
  readonly bio: Locator;
  readonly editSettingsLink: Locator;

  constructor(private readonly page: Page) {
    this.username = page.getByRole('heading', { level: 4 });
    // CSS last resort: the bio paragraph has no role or label of its own.
    this.bio = page.locator('.user-info p');
    this.editSettingsLink = page.getByRole('link', { name: 'Edit Profile Settings' });
  }

  async goto(username: string): Promise<void> {
    await this.page.goto(`/profile/${encodeURIComponent(username)}`);
  }
}
