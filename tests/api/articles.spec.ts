import { expect, test } from '../../src/fixtures';
import { seedArticle, uniqueNewArticle, uniqueTag } from '../../src/data/articles';
import { seedComment } from '../../src/data/comments';
import type {
  ArticleEnvelope,
  ArticlesEnvelope,
  ErrorsEnvelope,
  NewArticle,
  ProfileEnvelope,
} from '../../src/types/api';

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
  const created = await seedArticle(api.articles);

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
  const created = await seedArticle(api.articles);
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
  const created = await seedArticle(api.articles);

  const response = await api.articles.delete(created.slug);

  expect(response.status()).toBe(204);
  expect((await api.articles.get(created.slug)).status()).toBe(404);
});

test('two articles with the same title get different slugs', async ({ api }) => {
  const newArticle = uniqueNewArticle();

  const first = await seedArticle(api.articles, newArticle);
  const second = await seedArticle(api.articles, newArticle);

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
  const created = await seedArticle(api.articles);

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
  const created = await seedArticle(api.articles);

  const response = await otherApi.articles.delete(created.slug);

  expect(response.status()).toBe(403);
  expect((await api.articles.get(created.slug)).status()).toBe(200);
});

test('an article without a tagList gets an empty tag list and a slug made from its title', async ({
  api,
}) => {
  const suffix = uniqueTag();
  const newArticle: NewArticle = { ...uniqueNewArticle(), title: `Hello Big World ${suffix}` };

  const response = await api.articles.create(newArticle);

  expect(response.status()).toBe(201);
  const { article } = (await response.json()) as ArticleEnvelope;
  expect(article.slug).toBe(`hello-big-world-${suffix}`);
  expect(article.tagList).toEqual([]);
  const fetched = await api.articles.get(article.slug);
  expect(fetched.status()).toBe(200);
  expect(((await fetched.json()) as ArticleEnvelope).article.tagList).toEqual([]);
});

test('a tag repeated in the tagList is stored once', async ({ api }) => {
  const [repeated, single] = [uniqueTag(), uniqueTag()];

  const response = await api.articles.create({
    ...uniqueNewArticle(),
    tagList: [repeated, single, repeated],
  });

  expect(response.status()).toBe(201);
  const { article } = (await response.json()) as ArticleEnvelope;
  // K7: the API does not keep the order tags were entered in, so compare them as a set.
  expect([...article.tagList].sort()).toEqual([repeated, single].sort());
  const fetched = await api.articles.get(article.slug);
  expect([...((await fetched.json()) as ArticleEnvelope).article.tagList].sort()).toEqual(
    [repeated, single].sort(),
  );
});

test('a blank title, description and body return 422 naming each field', async ({ api }) => {
  const blank = await api.articles.create({ title: '', description: '', body: '' });
  const whitespaceTitle = await api.articles.create({ ...uniqueNewArticle(), title: '   ' });

  expect(blank.status()).toBe(422);
  expect(((await blank.json()) as ErrorsEnvelope).errors).toEqual({
    title: ["can't be blank"],
    description: ["can't be blank"],
    body: ["can't be blank"],
  });
  expect(whitespaceTitle.status()).toBe(422);
  expect(((await whitespaceTitle.json()) as ErrorsEnvelope).errors).toEqual({
    title: ["can't be blank"],
  });
});

test('creating an article without the article object returns 422', async ({ api, testUser }) => {
  const response = await api.articles.createRaw({});

  expect(response.status()).toBe(422);
  const body = (await response.json()) as ErrorsEnvelope;
  expect(Object.keys(body.errors).length).toBeGreaterThan(0);
  const list = await api.articles.list({ author: testUser.username });
  expect(((await list.json()) as ArticlesEnvelope).articlesCount).toBe(0);
});

test('creating an article without a token returns 401 and creates nothing', async ({
  anonymousApi,
}) => {
  const tag = uniqueTag();

  const response = await anonymousApi.articles.create({ ...uniqueNewArticle(), tagList: [tag] });

  expect(response.status()).toBe(401);
  const list = await anonymousApi.articles.list({ tag });
  expect(((await list.json()) as ArticlesEnvelope).articlesCount).toBe(0);
});

test('a signed-in reader sees favorited from their own view, and following false for a followed author (K9)', async ({
  api,
  otherApi,
  anonymousApi,
  otherUser,
}) => {
  const { slug } = await seedArticle(otherApi.articles);
  expect((await api.articles.favorite(slug)).status()).toBe(200);
  expect((await api.profiles.follow(otherUser.username)).status()).toBe(200);

  const views = {
    reader: await api.articles.get(slug),
    author: await otherApi.articles.get(slug),
    visitor: await anonymousApi.articles.get(slug),
  };

  const seen: Record<string, [boolean, boolean]> = {};
  for (const [who, response] of Object.entries(views)) {
    expect(response.status(), who).toBe(200);
    const { article } = (await response.json()) as ArticleEnvelope;
    seen[who] = [article.favorited, article.author.following];
  }
  // [favorited, author.following]: only the reader favorited the article. K9: the reader follows
  // the author, yet this endpoint says following is false; the profile below says true. When the
  // backend is fixed this fails, which is the signal to expect [true, true] for the reader.
  expect(seen).toEqual({ reader: [true, false], author: [false, false], visitor: [false, false] });
  const profile = await api.profiles.get(otherUser.username);
  expect(((await profile.json()) as ProfileEnvelope).profile.following).toBe(true);
});

test('updating only the body keeps the title, slug and description', async ({ api }) => {
  const created = await seedArticle(api.articles);

  const response = await api.articles.update(created.slug, { body: 'Only the body changed.' });

  expect(response.status()).toBe(200);
  const expected = {
    slug: created.slug,
    title: created.title,
    description: created.description,
    body: 'Only the body changed.',
  };
  expect(((await response.json()) as ArticleEnvelope).article).toMatchObject(expected);
  const fetched = await api.articles.get(created.slug);
  expect(fetched.status()).toBe(200);
  expect(((await fetched.json()) as ArticleEnvelope).article).toMatchObject(expected);
});

test('a new tagList on update replaces the old tags', async ({ api }) => {
  const created = await seedArticle(api.articles, {
    ...uniqueNewArticle(),
    tagList: [uniqueTag(), uniqueTag()],
  });
  const tagList = [uniqueTag()];

  const response = await api.articles.update(created.slug, { tagList });

  expect(response.status()).toBe(200);
  expect(((await response.json()) as ArticleEnvelope).article.tagList).toEqual(tagList);
  const fetched = await api.articles.get(created.slug);
  expect(((await fetched.json()) as ArticleEnvelope).article.tagList).toEqual(tagList);
});

test('updating an article without a token returns 401 and leaves it unchanged', async ({
  api,
  anonymousApi,
}) => {
  const created = await seedArticle(api.articles);

  const response = await anonymousApi.articles.update(created.slug, { body: 'No token.' });

  expect(response.status()).toBe(401);
  const fetched = await api.articles.get(created.slug);
  expect(((await fetched.json()) as ArticleEnvelope).article.body).toBe(created.body);
});

test('updating an unknown slug returns 404', async ({ api }) => {
  const response = await api.articles.update(`no-such-article-${uniqueTag()}`, { body: 'x' });

  expect(response.status()).toBe(404);
  expect(((await response.json()) as ErrorsEnvelope).errors).toEqual({ article: ['not found'] });
});

test('deleting an article without a token returns 401 and leaves it in place', async ({
  api,
  anonymousApi,
}) => {
  const created = await seedArticle(api.articles);

  const response = await anonymousApi.articles.delete(created.slug);

  expect(response.status()).toBe(401);
  expect((await api.articles.get(created.slug)).status()).toBe(200);
});

test('deleting an unknown slug, or an article a second time, returns 404', async ({ api }) => {
  const created = await seedArticle(api.articles);
  expect((await api.articles.delete(created.slug)).status()).toBe(204);

  for (const slug of [`no-such-article-${uniqueTag()}`, created.slug]) {
    const response = await api.articles.delete(slug);

    expect(response.status(), slug).toBe(404);
    expect(((await response.json()) as ErrorsEnvelope).errors, slug).toEqual({
      article: ['not found'],
    });
  }
});

test('an article with comments and favorites is deleted, and its comments are then not found', async ({
  api,
  otherApi,
  otherUser,
}) => {
  const { slug } = await seedArticle(api.articles);
  await seedComment(otherApi.comments, slug);
  expect((await otherApi.articles.favorite(slug)).status()).toBe(200);

  const response = await api.articles.delete(slug);

  expect(response.status()).toBe(204);
  const comments = await otherApi.comments.list(slug);
  expect(comments.status()).toBe(404);
  expect(((await comments.json()) as ErrorsEnvelope).errors).toEqual({ article: ['not found'] });
  const favorites = await otherApi.articles.list({ favorited: otherUser.username });
  expect(await favorites.json()).toEqual({ articles: [], articlesCount: 0 });
});
