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

  /** The Follow button for this profile; its name starts with an icon-font glyph. */
  followButton(username: string): Locator {
    // Case-sensitive: "Follow" never matches "Unfollow".
    return this.page.getByRole('button', { name: new RegExp(`Follow ${escapeRegExp(username)}$`) });
  }

  /** The Unfollow button, shown instead of Follow once the signed-in user follows this profile. */
  unfollowButton(username: string): Locator {
    return this.page.getByRole('button', {
      name: new RegExp(`Unfollow ${escapeRegExp(username)}$`),
    });
  }

  async goto(username: string): Promise<void> {
    await this.page.goto(`/profile/${encodeURIComponent(username)}`);
  }
}

function escapeRegExp(text: string): string {
  return text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}
