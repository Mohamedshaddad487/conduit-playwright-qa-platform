import type { Locator, Page } from '@playwright/test';
import { ArticleCard } from './article-card';

/** The home page and its global feed. Locators and actions only; assertions stay in the tests. */
export class HomePage {
  constructor(private readonly page: Page) {}

  async goto(): Promise<void> {
    await this.page.goto('/');
  }

  /** Opens the feed filtered by one tag, as a deep link. */
  async gotoTag(tag: string): Promise<void> {
    await this.page.goto(`/tag/${encodeURIComponent(tag)}`);
  }

  /** The preview card of one article in the feed, found by its exact title. */
  articleCard(title: string): ArticleCard {
    // CSS last resort: a preview card has no role or label of its own.
    return new ArticleCard(
      this.page.locator('.article-preview').filter({ has: this.feedArticle(title) }),
    );
  }

  /** An article preview in the feed, found by its exact title. */
  feedArticle(title: string): Locator {
    return this.page.getByRole('heading', { level: 1, name: title, exact: true });
  }

  /** The "Global Feed" tab. */
  globalFeedTab(): Locator {
    return this.page.getByRole('link', { name: 'Global Feed' });
  }

  /** The "Your Feed" tab, shown only to a signed-in user. */
  yourFeedTab(): Locator {
    return this.page.getByRole('link', { name: 'Your Feed' });
  }

  /** A tag in the Popular Tags sidebar; following it filters the feed to that tag. */
  popularTag(tag: string): Locator {
    // CSS last resort: the sidebar has no role or label; scoping keeps feed previews out.
    return this.page.locator('.sidebar').getByRole('link', { name: tag, exact: true });
  }

  /** A button of the feed's pagination, by page number. */
  paginationButton(pageNumber: number): Locator {
    return this.pagination().getByRole('button', { name: String(pageNumber), exact: true });
  }

  /** Every button of the feed's pagination. */
  paginationButtons(): Locator {
    return this.pagination().getByRole('button');
  }

  private pagination(): Locator {
    // CSS last resort: the pagination list has no label, and favorite buttons also show numbers.
    return this.page.locator('.pagination');
  }

  /** Every article preview in the feed, whatever its title. */
  feedArticles(): Locator {
    return this.page.getByRole('link', { name: /Read more/ });
  }
}
