import type { Locator, Page } from '@playwright/test';

/**
 * A single article view. Locators and actions only; assertions stay in the tests.
 * The app renders the article controls twice (in the banner and below the body); the locators
 * take the banner one.
 */
export class ArticlePage {
  readonly title: Locator;
  readonly body: Locator;
  readonly tags: Locator;
  readonly editLink: Locator;
  readonly deleteButton: Locator;
  /** The favorite toggle, whatever its state ("Favorite Article (0)" or "Unfavorite Article (1)"). */
  readonly favoriteButton: Locator;

  // Control names start with an icon-font glyph, so they are matched by their ending.
  constructor(private readonly page: Page) {
    this.title = page.getByRole('heading', { level: 1 });
    // CSS last resort: the rendered markdown has no role or label of its own.
    this.body = page.locator('.article-content');
    // CSS last resort: the tag pills share the article content with the rendered markdown.
    this.tags = page.locator('.article-content .tag-list li');
    this.editLink = page.getByRole('link', { name: /Edit Article$/ }).first();
    this.deleteButton = page.getByRole('button', { name: /Delete Article$/ }).first();
    this.favoriteButton = page
      .getByRole('button', { name: /(Favorite|Unfavorite) Article/ })
      .first();
  }

  async goto(slug: string): Promise<void> {
    await this.page.goto(`/article/${encodeURIComponent(slug)}`);
  }
}
