import { expect, test } from '../../src/fixtures';
import { seedArticle } from '../../src/data/articles';
import type { ArticleEnvelope } from '../../src/types/api';

test('favoriting an article marks it favorited and counts the favorite', async ({
  api,
  otherApi,
}) => {
  const { slug } = await seedArticle(otherApi.articles);

  const response = await api.articles.favorite(slug);

  expect(response.status()).toBe(200);
  const { article } = (await response.json()) as ArticleEnvelope;
  expect(article).toMatchObject({ slug, favorited: true, favoritesCount: 1 });
});

test('the favorites count adds up across users and drops when one unfavorites', async ({
  api,
  otherApi,
  anonymousApi,
}) => {
  const { slug } = await seedArticle(otherApi.articles);
  expect((await api.articles.favorite(slug)).status()).toBe(200);
  expect((await otherApi.articles.favorite(slug)).status()).toBe(200);
  const both = await anonymousApi.articles.get(slug);
  expect(both.status()).toBe(200);
  expect(((await both.json()) as ArticleEnvelope).article.favoritesCount).toBe(2);

  const response = await api.articles.unfavorite(slug);

  expect(response.status()).toBe(200);
  const { article } = (await response.json()) as ArticleEnvelope;
  expect(article).toMatchObject({ slug, favorited: false, favoritesCount: 1 });
});

test('unfavoriting an article is reflected when the user reads it again', async ({
  api,
  otherApi,
}) => {
  const { slug } = await seedArticle(otherApi.articles);
  expect((await api.articles.favorite(slug)).status()).toBe(200);

  expect((await api.articles.unfavorite(slug)).status()).toBe(200);

  const response = await api.articles.get(slug);
  expect(response.status()).toBe(200);
  const { article } = (await response.json()) as ArticleEnvelope;
  expect(article).toMatchObject({ favorited: false, favoritesCount: 0 });
});
