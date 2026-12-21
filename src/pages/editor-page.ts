import type { Locator, Page } from '@playwright/test';

export interface NewArticle {
  title: string;
  description: string;
  body: string;
}

/** The new-article form. Locators and actions only; assertions stay in the tests. */
export class EditorPage {
  private readonly title: Locator;
  private readonly description: Locator;
  private readonly body: Locator;
  private readonly publishButton: Locator;

  constructor(private readonly page: Page) {
    this.title = page.getByPlaceholder('Article Title');
    this.description = page.getByPlaceholder("What's this article about?");
    this.body = page.getByPlaceholder('Write your article (in markdown)');
    this.publishButton = page.getByRole('button', { name: 'Publish Article' });
  }

  async goto(): Promise<void> {
    await this.page.goto('/editor');
  }

  async publish(article: NewArticle): Promise<void> {
    await this.title.fill(article.title);
    await this.description.fill(article.description);
    await this.body.fill(article.body);
    await this.publishButton.click();
  }
}
