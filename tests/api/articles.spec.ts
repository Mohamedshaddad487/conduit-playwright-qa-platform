import { expect, test } from '../../src/fixtures';
import { uniqueNewArticle, uniqueTag } from '../../src/data/articles';
import type { ApiClients } from '../../src/fixtures';
import type { Article, ArticleEnvelope, ErrorsEnvelope, NewArticle } from '../../src/types/api';

async function createArticle(api: ApiClients, article: NewArticle): Promise<Article> {
  const response = await api.articles.create(article);
  expect(response.status()).toBe(201);
  return ((await response.json()) as ArticleEnvelope).article;
}

test('creating an article returns 201 with the article, its author and its tags', async ({
  api,
  testUser,
}) => {
  const newArticle = { ...uniqueNewArticle(), tagList: [uniqueTag()] };

  const response = await api.articles.create(newArticle);

  expect(response.status()).toBe(201);
  const { article } = (await response.json()) as ArticleEnvelope;
  expect(article).toMatchObject(newArticle);
  expect(article.slug).toBeTruthy();
  expect(article.author.username).toBe(testUser.username);
  expect(article.favoritesCount).toBe(0);
});

test('an article is returned by its slug', async ({ api, anonymousApi }) => {
  const created = await createArticle(api, uniqueNewArticle());

  const response = await anonymousApi.articles.get(created.slug);

  expect(response.status()).toBe(200);
  const { article } = (await response.json()) as ArticleEnvelope;
  expect(article).toMatchObject({
    slug: created.slug,
    title: created.title,
    description: created.description,
    body: created.body,
  });
});

test('the author updates an article and the new title gives it a new slug', async ({ api }) => {
  const created = await createArticle(api, uniqueNewArticle());
  const changes = { title: uniqueNewArticle().title, body: 'The updated body.' };

  const response = await api.articles.update(created.slug, changes);

  expect(response.status()).toBe(200);
  const { article } = (await response.json()) as ArticleEnvelope;
  expect(article).toMatchObject({ ...changes, description: created.description });
  expect(article.slug).not.toBe(created.slug);
  const fetched = await api.articles.get(article.slug);
  expect(fetched.status()).toBe(200);
  expect(((await fetched.json()) as ArticleEnvelope).article.body).toBe(changes.body);
});

test('the author deletes an article and it is then not found', async ({ api }) => {
  const created = await createArticle(api, uniqueNewArticle());

  const response = await api.articles.delete(created.slug);

  expect(response.status()).toBe(204);
  expect((await api.articles.get(created.slug)).status()).toBe(404);
});

test('two articles with the same title get different slugs', async ({ api }) => {
  const newArticle = uniqueNewArticle();

  const first = await createArticle(api, newArticle);
  const second = await createArticle(api, newArticle);

  expect(second.slug).not.toBe(first.slug);
  expect(second.title).toBe(first.title);
  expect((await api.articles.get(first.slug)).status()).toBe(200);
  expect((await api.articles.get(second.slug)).status()).toBe(200);
});

test('an unknown slug returns 404', async ({ anonymousApi }) => {
  const response = await anonymousApi.articles.get(`no-such-article-${uniqueTag()}`);

  expect(response.status()).toBe(404);
  const body = (await response.json()) as ErrorsEnvelope;
  expect(body.errors).toEqual({ article: ['not found'] });
});

test("updating another user's article returns 403 and leaves it unchanged", async ({
  api,
  otherApi,
}) => {
  const created = await createArticle(api, uniqueNewArticle());

  const response = await otherApi.articles.update(created.slug, { body: 'Not the author.' });

  expect(response.status()).toBe(403);
  const fetched = await api.articles.get(created.slug);
  expect(fetched.status()).toBe(200);
  expect(((await fetched.json()) as ArticleEnvelope).article.body).toBe(created.body);
});

test("deleting another user's article returns 403 and leaves it in place", async ({
  api,
  otherApi,
}) => {
  const created = await createArticle(api, uniqueNewArticle());

  const response = await otherApi.articles.delete(created.slug);

  expect(response.status()).toBe(403);
  expect((await api.articles.get(created.slug)).status()).toBe(200);
});
