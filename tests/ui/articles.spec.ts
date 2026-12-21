import { uniqueNewArticle, uniqueTag } from '../../src/data/articles';
import { expect, test } from '../../src/fixtures';
import type { ArticleEnvelope } from '../../src/types/api';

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

test('an article published with tags shows them on the article page', async ({
  authenticatedPage,
  editorPage,
  articlePage,
}) => {
  const article = { ...uniqueNewArticle(), tagList: [uniqueTag(), uniqueTag()] };

  await editorPage.goto();
  await editorPage.publish(article);

  await expect(authenticatedPage).toHaveURL(/\/article\//);
  await expect(articlePage.title).toHaveText(article.title);
  // The API does not keep the order tags were entered in, so check the set.
  await expect(articlePage.tags).toHaveCount(article.tagList.length);
  for (const tag of article.tagList) {
    await expect(articlePage.tags.filter({ hasText: tag })).toBeVisible();
  }
});

test('the author edits an article in the editor and sees the change published', async ({
  authenticatedPage,
  api,
  articlePage,
  editorPage,
}) => {
  const article = uniqueNewArticle();
  const created = await api.articles.create(article);
  expect(created.status()).toBe(201);
  const { slug } = ((await created.json()) as ArticleEnvelope).article;
  const body = 'The body after editing.';

  await articlePage.goto(slug);
  await articlePage.editLink.click();
  // The editor fills itself from the article; wait for it before editing.
  await expect(editorPage.title).toHaveValue(article.title);
  await editorPage.fillForm({ body });
  await editorPage.submit();

  await expect(authenticatedPage).toHaveURL(`/article/${slug}`);
  await expect(articlePage.title).toHaveText(article.title);
  await expect(articlePage.body).toHaveText(body);
});

test('an empty article form is not published and shows the missing fields', async ({
  authenticatedPage,
  editorPage,
}) => {
  await editorPage.goto();

  await editorPage.submit();

  await expect(editorPage.errors()).toContainText("title can't be blank");
  await expect(authenticatedPage).toHaveURL('/editor');
});

test("another user's article offers no edit or delete controls", async ({
  authenticatedPage,
  otherApi,
  articlePage,
}) => {
  const article = uniqueNewArticle();
  const created = await otherApi.articles.create(article);
  expect(created.status()).toBe(201);
  const { slug } = ((await created.json()) as ArticleEnvelope).article;

  await articlePage.goto(slug);

  await expect(authenticatedPage).toHaveURL(`/article/${slug}`);
  await expect(articlePage.title).toHaveText(article.title);
  await expect(articlePage.favoriteButton).toBeVisible();
  await expect(articlePage.editLink).toBeHidden();
  await expect(articlePage.deleteButton).toBeHidden();
});
