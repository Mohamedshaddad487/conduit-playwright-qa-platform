import { expect, test } from '../../src/fixtures';
import { seedArticle } from '../../src/data/articles';

test('a visitor who is not signed in sees no comment box on an article', async ({
  unauthenticatedPage,
  api,
  articlePage,
}) => {
  const { slug, title } = await seedArticle(api.articles);

  await articlePage.goto(slug);

  await expect(unauthenticatedPage).toHaveURL(`/article/${slug}`);
  await expect(articlePage.title).toHaveText(title);
  await expect(articlePage.signInToComment).toBeVisible();
  await expect(articlePage.commentBox).toBeHidden();
});
