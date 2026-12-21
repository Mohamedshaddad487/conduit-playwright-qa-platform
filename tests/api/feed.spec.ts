import { expect, test } from '../../src/fixtures';
import { seedArticle, seedArticlesInOrder, uniqueTag } from '../../src/data/articles';
import type { ArticlesEnvelope } from '../../src/types/api';

test("the global feed lists an author's articles newest first", async ({
  api,
  anonymousApi,
  testUser,
}) => {
  const seeded = await seedArticlesInOrder(api.articles, 3);

  const response = await anonymousApi.articles.list({ author: testUser.username });

  expect(response.status()).toBe(200);
  const { articles, articlesCount } = (await response.json()) as ArticlesEnvelope;
  expect(articlesCount).toBe(3);
  expect(articles.map((a) => a.slug)).toEqual(seeded.map((a) => a.slug).reverse());
  expect(new Set(articles.map((a) => a.author.username))).toEqual(new Set([testUser.username]));
});

test('Your Feed lists only the articles of followed authors', async ({
  api,
  otherApi,
  otherUser,
}) => {
  const followed = await seedArticle(otherApi.articles);
  await seedArticle(api.articles);
  expect((await api.profiles.follow(otherUser.username)).status()).toBe(200);

  const response = await api.articles.feed();

  expect(response.status()).toBe(200);
  const { articles, articlesCount } = (await response.json()) as ArticlesEnvelope;
  // A fresh user following one fresh author: the feed is the test's own.
  expect(articlesCount).toBe(1);
  expect(articles.map((a) => [a.slug, a.author.username])).toEqual([
    [followed.slug, otherUser.username],
  ]);
});

test('Your Feed without a token returns 401', async ({ anonymousApi }) => {
  const response = await anonymousApi.articles.feed();

  expect(response.status()).toBe(401);
});

test('limit and offset page through a tag, newest first', async ({ api, anonymousApi }) => {
  const tag = uniqueTag();
  const [oldest, middle, newest] = await seedArticlesInOrder(api.articles, 3, [tag]);

  const first = await anonymousApi.articles.list({ tag, limit: 2, offset: 0 });
  const second = await anonymousApi.articles.list({ tag, limit: 2, offset: 2 });
  const beyond = await anonymousApi.articles.list({ tag, limit: 2, offset: 4 });

  for (const response of [first, second, beyond]) {
    expect(response.status()).toBe(200);
  }
  const firstPage = (await first.json()) as ArticlesEnvelope;
  const secondPage = (await second.json()) as ArticlesEnvelope;
  const beyondPage = (await beyond.json()) as ArticlesEnvelope;
  expect(firstPage.articles.map((a) => a.slug)).toEqual([newest?.slug, middle?.slug]);
  expect(secondPage.articles.map((a) => a.slug)).toEqual([oldest?.slug]);
  expect(beyondPage.articles).toEqual([]);
  // The count is the total for the filter, not the size of the page.
  expect([firstPage, secondPage, beyondPage].map((p) => p.articlesCount)).toEqual([3, 3, 3]);
});
