import type { Locator, Page } from '@playwright/test';
import type { NewArticle } from '../types/api';

/** The article editor, for a new or an existing article. Locators and actions only; assertions stay in the tests. */
export class EditorPage {
  readonly title: Locator;
  readonly description: Locator;
  readonly body: Locator;
  /** The tag input; a tag becomes a pill when Enter is pressed in it. */
  readonly tagInput: Locator;
  /** The tag pills added so far, each with its remove icon. */
  readonly tagPills: Locator;
  private readonly publishButton: Locator;

  constructor(private readonly page: Page) {
    this.title = page.getByPlaceholder('Article Title');
    this.description = page.getByPlaceholder("What's this article about?");
    this.body = page.getByPlaceholder('Write your article (in markdown)');
    this.tagInput = page.getByPlaceholder('Enter tags');
    // CSS last resort: a tag pill is a bare <span> with no role or label.
    this.tagPills = page.locator('.tag-list .tag-pill');
    this.publishButton = page.getByRole('button', { name: 'Publish Article' });
  }

  async goto(slug?: string): Promise<void> {
    await this.page.goto(slug === undefined ? '/editor' : `/editor/${encodeURIComponent(slug)}`);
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
      await this.addTag(tag);
    }
  }

  /** Types a tag and confirms it with Enter. */
  async addTag(tag: string): Promise<void> {
    await this.tagInput.fill(tag);
    await this.tagInput.press('Enter');
  }

  /** The pill of one tag, found by its text. */
  tagPill(tag: string): Locator {
    return this.tagPills.filter({ hasText: tag });
  }

  /** Removes a tag through the remove icon on its pill. */
  async removeTag(tag: string): Promise<void> {
    // CSS last resort: the remove icon is a bare <i> with no role or label.
    await this.tagPill(tag).locator('.ion-close-round').click();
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
