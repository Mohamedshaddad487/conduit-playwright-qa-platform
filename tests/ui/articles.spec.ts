import { uniqueNewArticle } from '../../src/data/articles';
import { expect, test } from '../../src/fixtures';

test(
  'a signed-in user can create an article and see it published',
  { tag: '@critical' },
  async ({ authenticatedPage, editorPage, articlePage, header, testUser }) => {
    const article = uniqueNewArticle();

    await editorPage.goto();
    await editorPage.publish(article);

    await expect(authenticatedPage).toHaveURL(/\/article\//);
    await expect(articlePage.title).toHaveText(article.title);
    await expect(articlePage.body).toHaveText(article.body);
    await expect(header.profileLink(testUser.username)).toBeVisible();
  },
);
