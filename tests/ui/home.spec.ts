import { expect, test } from '../../src/fixtures';
import { uniqueTag } from '../../src/data/articles';

test('a visitor on the home page sees the banner and the Global Feed tab selected, and no Your Feed tab', async ({
  unauthenticatedPage,
  homePage,
}) => {
  await homePage.goto();

  await expect(unauthenticatedPage).toHaveURL('/');
  await expect(homePage.banner).toBeVisible();
  // The selected tab is marked only by the `active` class.
  await expect(homePage.globalFeedTab()).toHaveClass(/\bactive\b/);
  await expect(homePage.yourFeedTab()).toBeHidden();
});

test('a signed-in user on the home page sees the Your Feed and Global Feed tabs and no banner', async ({
  authenticatedPage,
  homePage,
  header,
  testUser,
}) => {
  await homePage.goto();

  await expect(authenticatedPage).toHaveURL('/');
  await expect(header.profileLink(testUser.username)).toBeVisible();
  await expect(homePage.yourFeedTab()).toBeVisible();
  await expect(homePage.globalFeedTab()).toBeVisible();
  await expect(homePage.banner).toBeHidden();
});

test('Your Feed of a user who follows nobody shows the empty-feed message', async ({
  authenticatedPage,
  homePage,
}) => {
  await homePage.goto();
  // Let the global feed finish loading first (K1: a late global-feed response overwrites Your Feed).
  await expect(homePage.globalFeedTab()).toHaveClass(/\bactive\b/);
  await expect(homePage.feedArticles().first().or(homePage.emptyList)).toBeVisible();

  await homePage.yourFeedTab().click();

  await expect(authenticatedPage).toHaveURL('/?feed=following');
  await expect(homePage.emptyYourFeed).toBeVisible();
  await expect(homePage.feedArticles()).toHaveCount(0);
});

test('reloading Your Feed keeps the Your Feed tab selected and its list loaded', async ({
  authenticatedPage,
  homePage,
}) => {
  // Opened directly, so only Your Feed is queried and K1 cannot apply.
  await homePage.gotoYourFeed();
  await expect(homePage.emptyYourFeed).toBeVisible();

  await authenticatedPage.reload();

  await expect(authenticatedPage).toHaveURL('/?feed=following');
  await expect(homePage.yourFeedTab()).toHaveClass(/\bactive\b/);
  await expect(homePage.globalFeedTab()).not.toHaveClass(/\bactive\b/);
  // The user follows nobody, so the loaded list is the empty Your Feed.
  await expect(homePage.emptyYourFeed).toBeVisible();
});

test('a tag no article carries shows the empty-list message, also on a page beyond the last', async ({
  page,
  homePage,
}) => {
  const tag = uniqueTag();

  await homePage.gotoTag(tag);
  await expect(page).toHaveURL(`/tag/${tag}`);
  await expect(homePage.emptyList).toBeVisible();
  await expect(homePage.feedArticles()).toHaveCount(0);
  await expect(homePage.paginationButtons()).toHaveCount(0);

  await homePage.gotoTag(tag, 9);
  await expect(page).toHaveURL(`/tag/${tag}?page=9`);
  await expect(homePage.emptyList).toBeVisible();
  await expect(homePage.feedArticles()).toHaveCount(0);
  await expect(homePage.paginationButtons()).toHaveCount(0);
});
