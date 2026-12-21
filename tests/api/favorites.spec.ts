import { expect, test } from '../../src/fixtures';
import type { ApiClients } from '../../src/fixtures';
import { seedArticle, uniqueTag } from '../../src/data/articles';
import type { Article, ArticleEnvelope, ErrorsEnvelope } from '../../src/types/api';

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

/** Reads an article through the API, to check what a favorite request did or did not change. */
async function readArticle(articles: ApiClients['articles'], slug: string): Promise<Article> {
  const response = await articles.get(slug);
  expect(response.status()).toBe(200);
  return ((await response.json()) as ArticleEnvelope).article;
}

test('favoriting without a token returns 401 and counts nothing', async ({
  otherApi,
  anonymousApi,
}) => {
  const { slug } = await seedArticle(otherApi.articles);

  const response = await anonymousApi.articles.favorite(slug);

  expect(response.status()).toBe(401);
  expect((await readArticle(anonymousApi.articles, slug)).favoritesCount).toBe(0);
});

test('favoriting an unknown slug returns 404', async ({ api }) => {
  const response = await api.articles.favorite(`no-such-article-${uniqueTag()}`);

  expect(response.status()).toBe(404);
  expect(((await response.json()) as ErrorsEnvelope).errors).toEqual({ article: ['not found'] });
});

test('favoriting the same article twice leaves the count at 1', async ({ api, otherApi }) => {
  const { slug } = await seedArticle(otherApi.articles);
  expect((await api.articles.favorite(slug)).status()).toBe(200);

  const response = await api.articles.favorite(slug);

  expect(response.status()).toBe(200);
  const { article } = (await response.json()) as ArticleEnvelope;
  expect(article).toMatchObject({ favorited: true, favoritesCount: 1 });
  expect(await readArticle(api.articles, slug)).toMatchObject({
    favorited: true,
    favoritesCount: 1,
  });
});

test('unfavoriting without a token returns 401 and keeps the favorite', async ({
  api,
  otherApi,
  anonymousApi,
}) => {
  const { slug } = await seedArticle(otherApi.articles);
  expect((await api.articles.favorite(slug)).status()).toBe(200);

  const response = await anonymousApi.articles.unfavorite(slug);

  expect(response.status()).toBe(401);
  expect(await readArticle(api.articles, slug)).toMatchObject({
    favorited: true,
    favoritesCount: 1,
  });
});

test('unfavoriting an unknown slug returns 404', async ({ api }) => {
  const response = await api.articles.unfavorite(`no-such-article-${uniqueTag()}`);

  expect(response.status()).toBe(404);
  expect(((await response.json()) as ErrorsEnvelope).errors).toEqual({ article: ['not found'] });
});

test('unfavoriting an article never favorited returns 200 and keeps the count at 0', async ({
  api,
  otherApi,
}) => {
  const { slug } = await seedArticle(otherApi.articles);

  const response = await api.articles.unfavorite(slug);

  expect(response.status()).toBe(200);
  const { article } = (await response.json()) as ArticleEnvelope;
  expect(article).toMatchObject({ slug, favorited: false, favoritesCount: 0 });
  expect(await readArticle(api.articles, slug)).toMatchObject({
    favorited: false,
    favoritesCount: 0,
  });
});
