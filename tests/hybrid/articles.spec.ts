import { expect, test } from '../../src/fixtures';
import { seedArticle, uniqueNewArticle } from '../../src/data/articles';

test(
  'an article seeded through the API appears on page 1 of the global feed',
  { tag: '@critical' },
  async ({ api, homePage }) => {
    const article = uniqueNewArticle();
    const response = await api.articles.create(article);
    expect(response.status()).toBe(201);

    await homePage.goto();

    // If this ever reports as flaky, scope it by author (issue #24 tracks that).
    await expect(homePage.feedArticle(article.title)).toBeVisible();
  },
);

test('an article deleted in the UI is no longer found through the API', async ({
  authenticatedPage,
  api,
  articlePage,
}) => {
  const { slug, title } = await seedArticle(api.articles);
  await articlePage.goto(slug);
  await expect(articlePage.title).toHaveText(title);

  await articlePage.deleteButton.click();

  await expect(authenticatedPage).toHaveURL('/');
  await expect.poll(async () => (await api.articles.get(slug)).status()).toBe(404);
});

test("another user's article offers no edit or delete controls", async ({
  authenticatedPage,
  otherApi,
  articlePage,
}) => {
  const { slug, title } = await seedArticle(otherApi.articles);

  await articlePage.goto(slug);

  await expect(authenticatedPage).toHaveURL(`/article/${slug}`);
  await expect(articlePage.title).toHaveText(title);
  await expect(articlePage.favoriteButton).toBeVisible();
  await expect(articlePage.editLink).toBeHidden();
  await expect(articlePage.deleteButton).toBeHidden();
});
