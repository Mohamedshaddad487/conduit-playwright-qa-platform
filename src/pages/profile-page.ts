import type { Locator, Page } from '@playwright/test';

/** A user's profile page. Locators and actions only; assertions stay in the tests. */
export class ProfilePage {
  readonly username: Locator;
  readonly bio: Locator;
  /** The profile picture in the header; the default avatar when the user has no image. */
  readonly avatar: Locator;
  readonly editSettingsLink: Locator;
  readonly myPostsTab: Locator;
  readonly favoritedPostsTab: Locator;
  /** The message shown when the selected tab lists no article. */
  readonly emptyList: Locator;

  constructor(private readonly page: Page) {
    this.username = page.getByRole('heading', { level: 4 });
    // CSS last resort: the bio paragraph has no role or label of its own.
    this.bio = page.locator('.user-info p');
    // CSS last resort: the profile picture has no alt text.
    this.avatar = page.locator('.user-info .user-img');
    this.editSettingsLink = page.getByRole('link', { name: 'Edit Profile Settings' });
    this.myPostsTab = page.getByRole('link', { name: 'My Posts', exact: true });
    this.favoritedPostsTab = page.getByRole('link', { name: 'Favorited Posts', exact: true });
    this.emptyList = page.getByText('No articles are here... yet.');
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

  /** An article preview in the selected tab, found by its exact title. */
  article(title: string): Locator {
    return this.page.getByRole('heading', { level: 1, name: title, exact: true });
  }

  /**
   * The error lists above the profile, for example when it fails to load; an error is one list item.
   */
  errors(): Locator {
    // The only lists without links: the nav bar and tab lists hold links.
    return this.page.getByRole('list').filter({ hasNot: this.page.getByRole('link') });
  }

  /** Every article preview in the selected tab, whatever its title. */
  articles(): Locator {
    return this.page.getByRole('link', { name: /Read more/ });
  }

  /** A button of the list's pagination, by page number. */
  paginationButton(pageNumber: number): Locator {
    return this.pagination().getByRole('button', { name: String(pageNumber), exact: true });
  }

  /** Every button of the list's pagination. */
  paginationButtons(): Locator {
    return this.pagination().getByRole('button');
  }

  private pagination(): Locator {
    // CSS last resort: the pagination list has no label, and favorite buttons also show numbers.
    return this.page.locator('.pagination');
  }
}

function escapeRegExp(text: string): string {
  return text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}
