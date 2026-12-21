import type { Locator, Page } from '@playwright/test';

/** The home page and its global feed. Locators and actions only; assertions stay in the tests. */
export class HomePage {
  constructor(private readonly page: Page) {}

  async goto(): Promise<void> {
    await this.page.goto('/');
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

  /** Every article preview in the feed, whatever its title. */
  feedArticles(): Locator {
    return this.page.getByRole('link', { name: /Read more/ });
  }
}
