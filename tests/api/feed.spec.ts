import { expect, test } from '../../src/fixtures';
import {
  seedArticle,
  seedArticlesInOrder,
  uniqueNewArticle,
  uniqueTag,
} from '../../src/data/articles';
import type { ArticlesEnvelope, ErrorsEnvelope } from '../../src/types/api';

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

test('the unfiltered global feed lists the newest article first, counts all and omits bodies', async ({
  api,
  anonymousApi,
}) => {
  const seeded = await seedArticle(api.articles);

  const response = await anonymousApi.articles.list();

  expect(response.status()).toBe(200);
  const { articles, articlesCount } = (await response.json()) as ArticlesEnvelope;
  expect(articles.length).toBeGreaterThan(0);
  expect(articlesCount).toBeGreaterThanOrEqual(articles.length);
  // Other workers seed articles in parallel, so the test's own article may not be first; the
  // list must still be newest first and start no older than it.
  const createdAt = articles.map((a) => Date.parse(a.createdAt));
  expect(createdAt).toEqual([...createdAt].sort((a, b) => b - a));
  expect(createdAt[0]).toBeGreaterThanOrEqual(Date.parse(seeded.createdAt));
  for (const article of articles) {
    expect(article).not.toHaveProperty('body');
  }
});

test('the favorited filter lists only the articles the named user favorited', async ({
  api,
  otherApi,
  anonymousApi,
  testUser,
}) => {
  const [first, , third] = await seedArticlesInOrder(otherApi.articles, 3);
  for (const article of [first, third]) {
    expect((await api.articles.favorite(article?.slug ?? '')).status()).toBe(200);
  }

  const response = await anonymousApi.articles.list({ favorited: testUser.username });

  expect(response.status()).toBe(200);
  const { articles, articlesCount } = (await response.json()) as ArticlesEnvelope;
  // A fresh user has favorited only the test's articles.
  expect(articlesCount).toBe(2);
  expect(articles.map((a) => a.slug)).toEqual([third?.slug, first?.slug]);
});

test('the tag and author filters together return only the articles matching both', async ({
  api,
  otherApi,
  anonymousApi,
  testUser,
}) => {
  const tag = uniqueTag();
  const match = await seedArticle(api.articles, { ...uniqueNewArticle(), tagList: [tag] });
  await seedArticle(otherApi.articles, { ...uniqueNewArticle(), tagList: [tag] });
  await seedArticle(api.articles, { ...uniqueNewArticle(), tagList: [uniqueTag()] });

  const response = await anonymousApi.articles.list({ tag, author: testUser.username });

  expect(response.status()).toBe(200);
  const { articles, articlesCount } = (await response.json()) as ArticlesEnvelope;
  expect(articlesCount).toBe(1);
  expect(articles.map((a) => a.slug)).toEqual([match.slug]);
});

test('an unknown author, tag or favoriting user gives an empty list, not a 404', async ({
  anonymousApi,
}) => {
  const unknown = `nobody-${uniqueTag()}`;

  for (const query of [{ author: unknown }, { tag: unknown }, { favorited: unknown }]) {
    const response = await anonymousApi.articles.list(query);

    expect(response.status(), JSON.stringify(query)).toBe(200);
    expect(await response.json(), JSON.stringify(query)).toEqual({
      articles: [],
      articlesCount: 0,
    });
  }
});

test('without a limit the global feed returns 20 articles and counts all 21', async ({
  api,
  anonymousApi,
}) => {
  const tag = uniqueTag();
  const seeded = await seedArticlesInOrder(api.articles, 21, [tag]);

  const response = await anonymousApi.articles.list({ tag });

  expect(response.status()).toBe(200);
  const { articles, articlesCount } = (await response.json()) as ArticlesEnvelope;
  expect(articlesCount).toBe(21);
  // The newest 20: only the oldest is left for the next page.
  expect(articles.map((a) => a.slug)).toEqual(
    seeded
      .slice(1)
      .map((a) => a.slug)
      .reverse(),
  );
});

test('an offset at or beyond the total gives an empty list and the unchanged count', async ({
  api,
  anonymousApi,
}) => {
  const tag = uniqueTag();
  await seedArticlesInOrder(api.articles, 2, [tag]);

  for (const offset of [2, 50]) {
    const response = await anonymousApi.articles.list({ tag, offset });

    expect(response.status(), `offset ${offset}`).toBe(200);
    expect(await response.json(), `offset ${offset}`).toEqual({ articles: [], articlesCount: 2 });
  }
});

test('a non-numeric limit returns 422 with an error on limit', async ({ anonymousApi }) => {
  const response = await anonymousApi.articles.list({ limit: 'twenty' });

  expect(response.status()).toBe(422);
  const body = (await response.json()) as ErrorsEnvelope;
  expect(Object.keys(body.errors)).toEqual(['limit']);
  expect(body.errors.limit?.length).toBeGreaterThan(0);
});

test('a signed-in reader sees favorited true only on the articles they favorited', async ({
  api,
  otherApi,
}) => {
  const tag = uniqueTag();
  const [notFavorited, favorited] = await seedArticlesInOrder(otherApi.articles, 2, [tag]);
  expect((await api.articles.favorite(favorited?.slug ?? '')).status()).toBe(200);

  const response = await api.articles.list({ tag });

  expect(response.status()).toBe(200);
  const { articles } = (await response.json()) as ArticlesEnvelope;
  expect(articles.map((a) => [a.slug, a.favorited, a.favoritesCount])).toEqual([
    [favorited?.slug, true, 1],
    [notFavorited?.slug, false, 0],
  ]);
});

test('Your Feed of a user who follows nobody is empty with a count of 0', async ({ api }) => {
  // The user's own article must not show up in their own feed either.
  await seedArticle(api.articles);

  const response = await api.articles.feed();

  expect(response.status()).toBe(200);
  expect(await response.json()).toEqual({ articles: [], articlesCount: 0 });
});

test('Your Feed lists newest first and pages with limit and offset', async ({
  api,
  otherApi,
  otherUser,
}) => {
  const [oldest, middle, newest] = await seedArticlesInOrder(otherApi.articles, 3);
  expect((await api.profiles.follow(otherUser.username)).status()).toBe(200);

  const first = await api.articles.feed({ limit: 2, offset: 0 });
  const second = await api.articles.feed({ limit: 2, offset: 2 });

  expect(first.status()).toBe(200);
  expect(second.status()).toBe(200);
  const firstPage = (await first.json()) as ArticlesEnvelope;
  const secondPage = (await second.json()) as ArticlesEnvelope;
  expect(firstPage.articles.map((a) => a.slug)).toEqual([newest?.slug, middle?.slug]);
  expect(secondPage.articles.map((a) => a.slug)).toEqual([oldest?.slug]);
  expect([firstPage.articlesCount, secondPage.articlesCount]).toEqual([3, 3]);
});

test("after unfollowing an author, the author's articles leave Your Feed", async ({
  api,
  otherApi,
  otherUser,
}) => {
  const { slug } = await seedArticle(otherApi.articles);
  expect((await api.profiles.follow(otherUser.username)).status()).toBe(200);
  const before = (await (await api.articles.feed()).json()) as ArticlesEnvelope;
  expect(before.articles.map((a) => a.slug)).toEqual([slug]);

  expect((await api.profiles.unfollow(otherUser.username)).status()).toBe(200);

  const response = await api.articles.feed();
  expect(response.status()).toBe(200);
  expect(await response.json()).toEqual({ articles: [], articlesCount: 0 });
});

test('Your Feed with an invalid token returns 401', async ({ apiAs }) => {
  const invalidTokenApi = await apiAs('not-a-valid-token');

  const response = await invalidTokenApi.articles.feed();

  expect(response.status()).toBe(401);
});
