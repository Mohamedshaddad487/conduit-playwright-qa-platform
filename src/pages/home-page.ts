import type { Locator, Page } from '@playwright/test';
import { ArticleCard } from './article-card';

/** The home page and its global feed. Locators and actions only; assertions stay in the tests. */
export class HomePage {
  /** The welcome banner, shown only to a visitor who is not signed in. */
  readonly banner: Locator;
  /** The message an empty list shows, for example under a tag no article carries. */
  readonly emptyList: Locator;
  /** The message Your Feed shows when the user follows nobody with articles. */
  readonly emptyYourFeed: Locator;

  constructor(private readonly page: Page) {
    // The banner heading is the logo; its alt text names it.
    this.banner = page.getByRole('heading', { level: 1, name: 'Conduit' });
    this.emptyList = page.getByText('No articles are here... yet.');
    this.emptyYourFeed = page.getByText('Your feed is empty.');
  }

  async goto(): Promise<void> {
    await this.page.goto('/');
  }

  /** Opens the feed filtered by one tag, as a deep link, optionally on a given page. */
  async gotoTag(tag: string, pageNumber?: number): Promise<void> {
    const query = pageNumber === undefined ? '' : `?page=${pageNumber}`;
    await this.page.goto(`/tag/${encodeURIComponent(tag)}${query}`);
  }

  /** Opens Your Feed directly, as a deep link. */
  async gotoYourFeed(): Promise<void> {
    await this.page.goto('/?feed=following');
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

  /** The "Global Feed" tab; the empty Your Feed message has a link of the same name. */
  globalFeedTab(): Locator {
    return this.feedToggle().getByRole('link', { name: 'Global Feed' });
  }

  /** The "Your Feed" tab, shown only to a signed-in user. */
  yourFeedTab(): Locator {
    return this.feedToggle().getByRole('link', { name: 'Your Feed' });
  }

  private feedToggle(): Locator {
    // CSS last resort: the feed tabs have no label of their own.
    return this.page.locator('.feed-toggle');
  }

  /** The tab of the selected tag, shown next to Global Feed while the feed is filtered by a tag. */
  tagTab(tag: string): Locator {
    // The tag tab is an <a> without href, so it has no link role.
    return this.feedToggle().getByText(tag, { exact: true });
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

  /** The list item around a pagination button; it carries the `active` class of the current page. */
  paginationItem(pageNumber: number): Locator {
    return this.pagination()
      .getByRole('listitem')
      .filter({ has: this.page.getByRole('button', { name: String(pageNumber), exact: true }) });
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
