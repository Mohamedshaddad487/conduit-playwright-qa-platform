import { expect, test } from '../../src/fixtures';
import {
  seedArticle,
  seedArticlesInOrder,
  uniqueNewArticle,
  uniqueTag,
} from '../../src/data/articles';

test('the tag filter shows only the articles with that tag', async ({ page, api, homePage }) => {
  const tag = uniqueTag();
  const tagged = await seedArticlesInOrder(api.articles, 2, [tag]);
  const untagged = await seedArticle(api.articles, { ...uniqueNewArticle(), tagList: [] });
  await homePage.goto();
  // The global feed holds at least the articles seeded above, so it is never empty here.
  // Let it finish loading first: at the pinned frontend a late global-feed response
  // overwrites the filtered list (each query is subscribed without cancelling).
  await expect(homePage.feedArticles().first()).toBeVisible();

  await homePage.popularTag(tag).click();

  await expect(page).toHaveURL(`/tag/${tag}`);
  // Only the test's own articles carry its tag, so the filtered list is the test's own.
  await expect(homePage.feedArticles()).toHaveCount(tagged.length);
  for (const article of tagged) {
    await expect(homePage.feedArticle(article.title)).toBeVisible();
  }
  await expect(homePage.feedArticle(untagged.title)).toBeHidden();
});

test('a tag page opened directly shows the tag tab and only the articles with that tag', async ({
  page,
  api,
  homePage,
}) => {
  const tag = uniqueTag();
  const tagged = await seedArticlesInOrder(api.articles, 2, [tag]);
  const untagged = await seedArticle(api.articles, { ...uniqueNewArticle(), tagList: [] });

  await homePage.gotoTag(tag);

  await expect(page).toHaveURL(`/tag/${tag}`);
  await expect(homePage.tagTab(tag)).toBeVisible();
  await expect(homePage.globalFeedTab()).not.toHaveClass(/\bactive\b/);
  // Only the test's own articles carry its tag, so the filtered list is the test's own.
  await expect(homePage.feedArticles()).toHaveCount(tagged.length);
  for (const article of tagged) {
    await expect(homePage.feedArticle(article.title)).toBeVisible();
  }
  await expect(homePage.feedArticle(untagged.title)).toBeHidden();
});

test('clicking Global Feed while a tag is selected leaves the filter and lists the unfiltered feed', async ({
  page,
  api,
  homePage,
}) => {
  const tag = uniqueTag();
  const tagged = await seedArticle(api.articles, { ...uniqueNewArticle(), tagList: [tag] });
  await seedArticle(api.articles, { ...uniqueNewArticle(), tagList: [] });
  await homePage.gotoTag(tag);
  await expect(homePage.feedArticles()).toHaveCount(1);
  await expect(homePage.feedArticle(tagged.title)).toBeVisible();

  await homePage.globalFeedTab().click();

  await expect(page).toHaveURL('/');
  await expect(homePage.globalFeedTab()).toHaveClass(/\bactive\b/);
  await expect(homePage.tagTab(tag)).toBeHidden();
  // Only one article carries the tag; the unfiltered feed holds at least the two seeded here.
  await expect.poll(() => homePage.feedArticles().count()).toBeGreaterThan(1);
});
