import type { Locator, Page } from '@playwright/test';
import type { NewArticle } from '../types/api';

/** The article editor, for a new or an existing article. Locators and actions only; assertions stay in the tests. */
export class EditorPage {
  readonly title: Locator;
  private readonly description: Locator;
  private readonly body: Locator;
  private readonly tags: Locator;
  private readonly publishButton: Locator;

  constructor(private readonly page: Page) {
    this.title = page.getByPlaceholder('Article Title');
    this.description = page.getByPlaceholder("What's this article about?");
    this.body = page.getByPlaceholder('Write your article (in markdown)');
    this.tags = page.getByPlaceholder('Enter tags');
    this.publishButton = page.getByRole('button', { name: 'Publish Article' });
  }

  async goto(): Promise<void> {
    await this.page.goto('/editor');
  }

  async publish(article: NewArticle): Promise<void> {
    await this.fillForm(article);
    await this.submit();
  }

  /**
   * Fills only the given fields; tags are added one by one. When editing an existing article the
   * form fills itself after it loads, so wait for a known value (for example the title) first.
   */
  async fillForm(article: Partial<NewArticle>): Promise<void> {
    const fields: [Locator, string | undefined][] = [
      [this.title, article.title],
      [this.description, article.description],
      [this.body, article.body],
    ];
    for (const [field, value] of fields) {
      if (value !== undefined) {
        await field.fill(value);
      }
    }
    for (const tag of article.tagList ?? []) {
      await this.tags.fill(tag);
      await this.tags.press('Enter');
    }
  }

  async submit(): Promise<void> {
    await this.publishButton.click();
  }

  /** The server's validation errors shown above the form, for example "title can't be blank". */
  errors(): Locator {
    // The only list on the page without links: the nav bar lists hold links.
    return this.page.getByRole('list').filter({ hasNot: this.page.getByRole('link') });
  }
}
