import { expect, test } from '../../src/fixtures';
import { uniqueNewArticle } from '../../src/data/articles';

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
