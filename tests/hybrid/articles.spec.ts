import { expect, test } from '../../src/fixtures';
import { seedArticle, uniqueNewArticle, uniqueTag } from '../../src/data/articles';
import { seedComment } from '../../src/data/comments';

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

test('a visitor sees the article, its author, the follow and favorite buttons and the comments without delete icons', async ({
  unauthenticatedPage,
  api,
  articlePage,
  testUser,
}) => {
  const tag = uniqueTag();
  const article = await seedArticle(api.articles, { ...uniqueNewArticle(), tagList: [tag] });
  const comment = await seedComment(api.comments, article.slug);

  await articlePage.goto(article.slug);

  await expect(unauthenticatedPage).toHaveURL(`/article/${article.slug}`);
  await expect(articlePage.title).toHaveText(article.title);
  await expect(articlePage.body).toContainText(article.body);
  await expect(articlePage.tags).toHaveText([tag]);
  await expect(articlePage.authorLink(testUser.username)).toHaveAttribute(
    'href',
    `/profile/${testUser.username}`,
  );
  await expect(articlePage.followButton).toContainText(`Follow ${testUser.username}`);
  await expect(articlePage.favoriteButton).toHaveText(/Favorite Article \(0\)$/);
  await expect(articlePage.comment(comment.body)).toBeVisible();
  await expect(articlePage.commentDeleteIcons).toHaveCount(0);
});

test('the author sees edit and delete controls and no follow or favorite buttons', async ({
  authenticatedPage,
  api,
  articlePage,
}) => {
  const { slug, title } = await seedArticle(api.articles);

  await articlePage.goto(slug);

  await expect(authenticatedPage).toHaveURL(`/article/${slug}`);
  await expect(articlePage.title).toHaveText(title);
  await expect(articlePage.editLink).toBeVisible();
  await expect(articlePage.deleteButton).toBeVisible();
  await expect(articlePage.followButton).toBeHidden();
  await expect(articlePage.favoriteButton).toBeHidden();
});
