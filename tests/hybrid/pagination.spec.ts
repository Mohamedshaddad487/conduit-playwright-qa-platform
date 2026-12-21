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

test('exactly ten articles under one tag fit on one page with a single page button', async ({
  page,
  api,
  homePage,
}) => {
  const tag = uniqueTag();
  await seedArticlesInOrder(api.articles, 10, [tag]);

  await homePage.gotoTag(tag);

  await expect(page).toHaveURL(`/tag/${tag}`);
  await expect(homePage.feedArticles()).toHaveCount(10);
  await expect(homePage.paginationButtons()).toHaveText(['1']);
});

test('page 2 of a tag is kept on reload and its page button is marked active', async ({
  page,
  api,
  homePage,
}) => {
  const tag = uniqueTag();
  const oldest = (await seedArticlesInOrder(api.articles, 11, [tag])).at(0)!;
  await homePage.gotoTag(tag);
  await expect(homePage.feedArticles()).toHaveCount(10);
  await homePage.paginationButton(2).click();
  await expect(page).toHaveURL(`/tag/${tag}?page=2`);
  await expect(homePage.feedArticles()).toHaveCount(1);

  await page.reload();

  await expect(page).toHaveURL(`/tag/${tag}?page=2`);
  await expect(homePage.feedArticles()).toHaveCount(1);
  await expect(homePage.feedArticle(oldest.title)).toBeVisible();
  // The current page is marked only by the `active` class.
  await expect(homePage.paginationItem(2)).toHaveClass(/\bactive\b/);
  await expect(homePage.paginationItem(1)).not.toHaveClass(/\bactive\b/);
});

test('eleven articles from followed authors spread Your Feed over two pages and page 2 keeps the feed in the URL', async ({
  authenticatedPage,
  api,
  otherApi,
  otherUser,
  homePage,
}) => {
  const oldest = (await seedArticlesInOrder(otherApi.articles, 11)).at(0)!;
  expect((await api.profiles.follow(otherUser.username)).status()).toBe(200);
  // Opened directly, so only Your Feed is queried and K1 cannot apply.
  await homePage.gotoYourFeed();
  // The test user is new and follows only otherUser, so this feed is the test's own.
  await expect(homePage.feedArticles()).toHaveCount(10);
  await expect(homePage.feedArticle(oldest.title)).toBeHidden();
  await expect(homePage.paginationButtons()).toHaveText(['1', '2']);

  await homePage.paginationButton(2).click();

  await expect(authenticatedPage).toHaveURL('/?feed=following&page=2');
  await expect(homePage.yourFeedTab()).toHaveClass(/\bactive\b/);
  await expect(homePage.feedArticles()).toHaveCount(1);
  await expect(homePage.feedArticle(oldest.title)).toBeVisible();
});
