import { expect, test } from '../../src/fixtures';
import { seedArticle } from '../../src/data/articles';
import type { ApiClients } from '../../src/fixtures';
import type { Profile, ProfileEnvelope } from '../../src/types/api';

async function getProfile(api: ApiClients, username: string): Promise<Profile> {
  const response = await api.profiles.get(username);
  expect(response.status()).toBe(200);
  return ((await response.json()) as ProfileEnvelope).profile;
}

test('Your Feed shows only the articles of followed authors', async ({
  authenticatedPage,
  api,
  otherApi,
  otherUser,
  homePage,
}) => {
  const followed = await seedArticle(otherApi.articles);
  const own = await seedArticle(api.articles);
  expect((await api.profiles.follow(otherUser.username)).status()).toBe(200);
  await homePage.goto();
  // Let the global feed finish loading first: at the pinned frontend a global-feed response that
  // arrives after the tab switch overwrites Your Feed (each query is subscribed without cancelling).
  await expect(homePage.feedArticles().first()).toBeVisible();

  await homePage.yourFeedTab().click();

  await expect(authenticatedPage).toHaveURL('/?feed=following');
  // The test user is new and follows one author, so this feed is the test's own. The global feed
  // holds at least the test's two articles, so a count of 1 also proves Your Feed has rendered.
  await expect(homePage.feedArticles()).toHaveCount(1);
  await expect(homePage.feedArticle(followed.title)).toBeVisible();
  await expect(homePage.feedArticle(own.title)).toBeHidden();
});

test('a user followed and then unfollowed in the UI is confirmed through the API each time', async ({
  authenticatedPage,
  api,
  otherUser,
  profilePage,
}) => {
  await profilePage.goto(otherUser.username);
  await expect(profilePage.username).toHaveText(otherUser.username);

  // The button flips only after the API has answered, so one API read per step is enough.
  await profilePage.followButton(otherUser.username).click();
  await expect(profilePage.unfollowButton(otherUser.username)).toBeVisible();
  expect((await getProfile(api, otherUser.username)).following).toBe(true);

  await profilePage.unfollowButton(otherUser.username).click();
  await expect(profilePage.followButton(otherUser.username)).toBeVisible();
  expect((await getProfile(api, otherUser.username)).following).toBe(false);
  await expect(authenticatedPage).toHaveURL(`/profile/${otherUser.username}`);
});

test('a visitor who clicks Follow on an article page is sent to the login page', async ({
  unauthenticatedPage,
  api,
  articlePage,
}) => {
  const { slug, title } = await seedArticle(api.articles);
  await articlePage.goto(slug);
  await expect(articlePage.title).toHaveText(title);

  await articlePage.followButton.click();

  await expect(unauthenticatedPage).toHaveURL('/login');
});

test("an article's author followed and then unfollowed from the article page is confirmed through the API each time", async ({
  authenticatedPage,
  api,
  otherApi,
  otherUser,
  articlePage,
}) => {
  const { slug, title } = await seedArticle(otherApi.articles);
  await articlePage.goto(slug);
  await expect(articlePage.title).toHaveText(title);

  // The button flips only after the API has answered, so one API read per step is enough.
  await articlePage.followButton.click();
  await expect(articlePage.unfollowButton).toHaveText(`Unfollow ${otherUser.username}`);
  expect((await getProfile(api, otherUser.username)).following).toBe(true);

  await articlePage.unfollowButton.click();
  await expect(articlePage.followButton).toHaveText(`Follow ${otherUser.username}`);
  expect((await getProfile(api, otherUser.username)).following).toBe(false);
  await expect(authenticatedPage).toHaveURL(`/article/${slug}`);
});
