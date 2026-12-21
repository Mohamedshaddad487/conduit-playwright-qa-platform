import { randomUUID } from 'node:crypto';
import { expect, test } from '../../src/fixtures';

test(
  'a signed-in user can create an article and see it published',
  { tag: '@critical' },
  async ({ authenticatedPage, editorPage, articlePage, header, testUser }) => {
    const title = `Article ${randomUUID()}`;
    const article = { title, description: 'A short description', body: 'The article body.' };

    await editorPage.goto();
    await editorPage.publish(article);

    await expect(authenticatedPage).toHaveURL(/\/article\//);
    await expect(articlePage.title).toHaveText(title);
    await expect(articlePage.body).toHaveText(article.body);
    await expect(header.profileLink(testUser.username)).toBeVisible();
  },
);
