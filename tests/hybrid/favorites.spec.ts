import { expect, test } from '../../src/fixtures';
import { seedArticle } from '../../src/data/articles';
import type { ArticleEnvelope } from '../../src/types/api';

test('an article favorited in the UI has its favorites count raised in the API', async ({
  authenticatedPage,
  api,
  otherApi,
  articlePage,
}) => {
  const { slug, title } = await seedArticle(otherApi.articles);
  await articlePage.goto(slug);
  await expect(articlePage.title).toHaveText(title);
  await expect(articlePage.favoriteButton).toHaveText(/Favorite Article \(0\)$/);

  await articlePage.favoriteButton.click();

  // The button flips only after the API has answered, so one API read is enough.
  await expect(articlePage.favoriteButton).toHaveText(/Unfavorite Article \(1\)$/);
  const response = await api.articles.get(slug);
  expect(response.status()).toBe(200);
  const { article } = (await response.json()) as ArticleEnvelope;
  expect(article).toMatchObject({ favorited: true, favoritesCount: 1 });
  await expect(authenticatedPage).toHaveURL(`/article/${slug}`);
});
