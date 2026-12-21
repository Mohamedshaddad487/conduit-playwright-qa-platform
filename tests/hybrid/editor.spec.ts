import { expect, test } from '../../src/fixtures';
import { seedArticle, uniqueNewArticle, uniqueTag } from '../../src/data/articles';
import type { ApiClients } from '../../src/fixtures';
import type { Article, ArticleEnvelope } from '../../src/types/api';

async function getArticle(api: ApiClients, slug: string): Promise<Article> {
  const response = await api.articles.get(slug);
  expect(response.status()).toBe(200);
  return ((await response.json()) as ArticleEnvelope).article;
}

test('the editor of an existing article loads its title, description, body and tags', async ({
  authenticatedPage,
  api,
  editorPage,
}) => {
  const tags = [uniqueTag(), uniqueTag()];
  const article = await seedArticle(api.articles, {
    ...uniqueNewArticle(),
    body: 'The body to load.',
    tagList: tags,
  });

  await editorPage.goto(article.slug);

  await expect(authenticatedPage).toHaveURL(`/editor/${article.slug}`);
  await expect(editorPage.title).toHaveValue(article.title);
  await expect(editorPage.description).toHaveValue(article.description);
  await expect(editorPage.body).toHaveValue(article.body);
  // The API does not keep the order tags were entered in (K7), so check the set.
  await expect(editorPage.tagPills).toHaveCount(tags.length);
  for (const tag of tags) {
    await expect(editorPage.tagPill(tag)).toBeVisible();
  }
});

test('changing the title in the editor opens the article under its new slug', async ({
  authenticatedPage,
  api,
  editorPage,
  articlePage,
}) => {
  const article = await seedArticle(api.articles);
  const newTitle = uniqueNewArticle().title;
  await editorPage.goto(article.slug);
  await expect(editorPage.title).toHaveValue(article.title);

  await editorPage.fillForm({ title: newTitle });
  await editorPage.submit();

  await expect(articlePage.title).toHaveText(newTitle);
  const newSlug = decodeURIComponent(new URL(authenticatedPage.url()).pathname).replace(
    /^\/article\//,
    '',
  );
  expect(newSlug).not.toBe(article.slug);
  expect((await getArticle(api, newSlug)).title).toBe(newTitle);
});

test('a tag added and another removed in the editor are saved', async ({
  authenticatedPage,
  api,
  editorPage,
  articlePage,
}) => {
  const [kept, removed, added] = [uniqueTag(), uniqueTag(), uniqueTag()];
  const article = await seedArticle(api.articles, {
    ...uniqueNewArticle(),
    tagList: [kept, removed],
  });
  await editorPage.goto(article.slug);
  await expect(editorPage.title).toHaveValue(article.title);
  await expect(editorPage.tagPills).toHaveCount(2);

  await editorPage.removeTag(removed);
  await editorPage.addTag(added);
  await editorPage.submit();

  await expect(authenticatedPage).toHaveURL(`/article/${article.slug}`);
  await expect(articlePage.title).toHaveText(article.title);
  // Compared as a set: the API does not keep the order tags were entered in (K7).
  expect([...(await getArticle(api, article.slug)).tagList].sort()).toEqual([kept, added].sort());
});

test("another user who opens the editor of someone else's article is sent to the home page", async ({
  authenticatedPage,
  otherApi,
  editorPage,
}) => {
  const article = await seedArticle(otherApi.articles);

  await editorPage.goto(article.slug);

  await expect(authenticatedPage).toHaveURL('/');
});
