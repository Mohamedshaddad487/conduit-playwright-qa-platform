import { expect, test } from '../../src/fixtures';
import { seedArticle, uniqueNewArticle, uniqueTag } from '../../src/data/articles';

test("an article card shows the article's title, description, author, date, tags and favorites count", async ({
  page,
  api,
  otherApi,
  testUser,
  homePage,
}) => {
  const tags = [uniqueTag(), uniqueTag()];
  const article = await seedArticle(api.articles, { ...uniqueNewArticle(), tagList: tags });
  expect((await otherApi.articles.favorite(article.slug)).status()).toBe(200);
  // The browser runs in the same time zone as this test, so the date pipe gives this text.
  const date = new Date(article.createdAt).toLocaleDateString('en-US', { dateStyle: 'long' });

  // The tag is unique to this test, so the filtered feed holds only this article.
  await homePage.gotoTag(tags[0]!);

  await expect(page).toHaveURL(`/tag/${tags[0]}`);
  const card = homePage.articleCard(article.title);
  await expect(card.title).toHaveText(article.title);
  await expect(card.description).toHaveText(article.description);
  await expect(card.authorLink).toHaveText(testUser.username);
  await expect(card.date).toHaveText(date);
  // The API does not keep the order tags were entered in (K7), so check the set.
  await expect(card.tags).toHaveCount(tags.length);
  for (const tag of tags) {
    await expect(card.tags.filter({ hasText: tag })).toHaveCount(1);
  }
  await expect(card.favoriteButton).toHaveText('1');
});

test("an article card's title and Read more open the article, and its author name opens the author's profile", async ({
  page,
  api,
  testUser,
  homePage,
  articlePage,
  profilePage,
}) => {
  const tag = uniqueTag();
  const article = await seedArticle(api.articles, { ...uniqueNewArticle(), tagList: [tag] });
  const card = homePage.articleCard(article.title);

  await homePage.gotoTag(tag);
  await card.title.click();
  await expect(page).toHaveURL(`/article/${article.slug}`);
  await expect(articlePage.title).toHaveText(article.title);

  await homePage.gotoTag(tag);
  await card.readMore.click();
  await expect(page).toHaveURL(`/article/${article.slug}`);
  await expect(articlePage.title).toHaveText(article.title);

  await homePage.gotoTag(tag);
  await card.authorLink.click();
  await expect(page).toHaveURL(`/profile/${testUser.username}`);
  await expect(profilePage.username).toHaveText(testUser.username);
});
