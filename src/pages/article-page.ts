import type { Locator, Page } from '@playwright/test';

/** A single article view. Locators only; assertions stay in the tests. */
export class ArticlePage {
  readonly title: Locator;
  readonly body: Locator;

  constructor(page: Page) {
    this.title = page.getByRole('heading', { level: 1 });
    // CSS last resort: the rendered markdown has no role or label of its own.
    this.body = page.locator('.article-content');
  }
}
