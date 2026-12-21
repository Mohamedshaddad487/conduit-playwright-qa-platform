import { expect, test } from '../../src/fixtures';
import { uniqueNewArticle } from '../../src/data/articles';
import type { ArticleEnvelope } from '../../src/types/api';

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
  homePage,
}) => {
  const article = uniqueNewArticle();
  const created = await api.articles.create(article);
  expect(created.status()).toBe(201);
  const { slug } = ((await created.json()) as ArticleEnvelope).article;
  await articlePage.goto(slug);
  await expect(articlePage.title).toHaveText(article.title);

  await articlePage.deleteButton.click();

  await expect(authenticatedPage).toHaveURL('/');
  await expect(homePage.globalFeedTab()).toBeVisible();
  await expect.poll(async () => (await api.articles.get(slug)).status()).toBe(404);
});
