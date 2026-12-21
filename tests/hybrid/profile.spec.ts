import { expect, test } from '../../src/fixtures';
import { seedArticle, seedArticlesInOrder } from '../../src/data/articles';

test("a profile's My Posts tab lists the user's own articles and not other users'", async ({
  page,
  api,
  otherApi,
  profilePage,
  testUser,
}) => {
  const own = await seedArticlesInOrder(api.articles, 2);
  const others = await seedArticle(otherApi.articles);

  await profilePage.goto(testUser.username);

  await expect(page).toHaveURL(`/profile/${testUser.username}`);
  // The list is filtered by author and the user is new, so it holds only the test's own articles.
  await expect(profilePage.articles()).toHaveCount(own.length);
  for (const article of own) {
    await expect(profilePage.article(article.title)).toBeVisible();
  }
  await expect(profilePage.article(others.title)).toBeHidden();
});

test("a profile's Favorited Posts tab lists the articles the user favorited", async ({
  page,
  api,
  otherApi,
  profilePage,
  testUser,
}) => {
  const favorited = await seedArticle(otherApi.articles);
  const notFavorited = await seedArticle(otherApi.articles);
  expect((await api.articles.favorite(favorited.slug)).status()).toBe(200);
  await profilePage.goto(testUser.username);
  // The user has written nothing, so My Posts is empty.
  await expect(profilePage.emptyList).toBeVisible();

  await profilePage.favoritedPostsTab.click();

  await expect(page).toHaveURL(`/profile/${testUser.username}/favorites`);
  await expect(profilePage.articles()).toHaveCount(1);
  await expect(profilePage.article(favorited.title)).toBeVisible();
  await expect(profilePage.article(notFavorited.title)).toBeHidden();
});

test("eleven articles by one author spread over two pages of the profile's My Posts", async ({
  api,
  profilePage,
  testUser,
}) => {
  const seeded = await seedArticlesInOrder(api.articles, 11);
  // Seeded oldest first, so the first one is the oldest.
  const oldest = seeded.at(0)!;
  await profilePage.goto(testUser.username);
  // Ten per page: page 1 holds the ten newest, so the oldest is not on it.
  await expect(profilePage.articles()).toHaveCount(10);
  await expect(profilePage.article(oldest.title)).toBeHidden();
  await expect(profilePage.paginationButtons()).toHaveText(['1', '2']);

  await profilePage.paginationButton(2).click();

  await expect(profilePage.articles()).toHaveCount(1);
  await expect(profilePage.article(oldest.title)).toBeVisible();
});

test('a profile the user already follows loads with the Unfollow button', async ({
  authenticatedPage,
  api,
  otherUser,
  profilePage,
}) => {
  expect((await api.profiles.follow(otherUser.username)).status()).toBe(200);

  await profilePage.goto(otherUser.username);

  await expect(authenticatedPage).toHaveURL(`/profile/${otherUser.username}`);
  await expect(profilePage.username).toHaveText(otherUser.username);
  await expect(profilePage.unfollowButton(otherUser.username)).toBeVisible();
  await expect(profilePage.followButton(otherUser.username)).toBeHidden();
});
