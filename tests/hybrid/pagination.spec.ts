import { expect, test } from '../../src/fixtures';
import { seedArticlesInOrder, uniqueTag } from '../../src/data/articles';

test('eleven articles under one tag spread over two pages, the oldest on page 2', async ({
  page,
  api,
  homePage,
}) => {
  const tag = uniqueTag();
  const seeded = await seedArticlesInOrder(api.articles, 11, [tag]);
  // Seeded oldest first, so the first one is the oldest.
  const oldest = seeded.at(0)!;
  await homePage.goto();
  // Let the global feed finish loading first (see the tag filter test).
  await expect(homePage.feedArticles().first()).toBeVisible();
  await homePage.popularTag(tag).click();
  await expect(page).toHaveURL(`/tag/${tag}`);
  // Ten per page: page 1 holds the ten newest, so the oldest is not on it.
  await expect(homePage.feedArticles()).toHaveCount(10);
  await expect(homePage.feedArticle(oldest.title)).toBeHidden();
  await expect(homePage.paginationButtons()).toHaveText(['1', '2']);

  await homePage.paginationButton(2).click();

  await expect(homePage.feedArticles()).toHaveCount(1);
  await expect(homePage.feedArticle(oldest.title)).toBeVisible();
});
