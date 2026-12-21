import type { Locator } from '@playwright/test';

/**
 * One article preview card in a feed. Locators only; assertions stay in the tests.
 * The whole card body (title, description, "Read more..." and tags) is one link to the article.
 */
export class ArticleCard {
  readonly title: Locator;
  readonly description: Locator;
  readonly readMore: Locator;
  /** The author's name, a link to the author's profile. */
  readonly authorLink: Locator;
  readonly date: Locator;
  readonly tags: Locator;
  /** The favorite toggle; its text is the favorites count. */
  readonly favoriteButton: Locator;

  constructor(readonly root: Locator) {
    this.title = root.getByRole('heading', { level: 1 });
    // CSS last resort: the description is a bare paragraph inside the card link.
    this.description = root.locator('.preview-link p');
    this.readMore = root.getByText('Read more...');
    // CSS last resort: the avatar link has the same target and no name, so the name link is scoped.
    this.authorLink = root.locator('.info').getByRole('link');
    // CSS last resort: the date is a bare <span> with no role or label.
    this.date = root.locator('.info .date');
    this.tags = root.getByRole('listitem');
    this.favoriteButton = root.getByRole('button');
  }
}
