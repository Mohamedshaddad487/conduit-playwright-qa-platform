import { expect, test } from '../../src/fixtures';
import { seedArticle } from '../../src/data/articles';
import { seedComment, uniqueCommentBody } from '../../src/data/comments';
import type { ApiClients } from '../../src/fixtures';
import type { Comment, CommentsEnvelope } from '../../src/types/api';

async function listComments(api: ApiClients, slug: string): Promise<Comment[]> {
  const response = await api.comments.list(slug);
  expect(response.status()).toBe(200);
  return ((await response.json()) as CommentsEnvelope).comments;
}

test('a comment posted and then deleted in the UI is confirmed through the API each time', async ({
  authenticatedPage,
  api,
  otherApi,
  articlePage,
  testUser,
}) => {
  const { slug, title } = await seedArticle(otherApi.articles);
  const body = uniqueCommentBody();
  await articlePage.goto(slug);
  await expect(articlePage.title).toHaveText(title);

  // The UI renders the comment only after the API has answered, so no polling is needed.
  await articlePage.postComment(body);
  await expect(articlePage.comment(body)).toBeVisible();
  const afterPost = await listComments(api, slug);
  expect(afterPost.map((c) => [c.body, c.author.username])).toEqual([[body, testUser.username]]);

  // Likewise the UI removes the comment only after the API has answered.
  await articlePage.deleteComment(body);
  await expect(articlePage.comment(body)).toBeHidden();
  expect(await listComments(api, slug)).toEqual([]);
  await expect(authenticatedPage).toHaveURL(`/article/${slug}`);
});

test('a visitor who is not signed in sees no comment box on an article', async ({
  unauthenticatedPage,
  api,
  articlePage,
}) => {
  const { slug, title } = await seedArticle(api.articles);

  await articlePage.goto(slug);

  await expect(unauthenticatedPage).toHaveURL(`/article/${slug}`);
  await expect(articlePage.title).toHaveText(title);
  await expect(articlePage.signInToComment).toBeVisible();
  await expect(articlePage.commentBox).toBeHidden();
});

test('a newly posted comment is shown above the older ones and the comment box is cleared', async ({
  authenticatedPage,
  api,
  otherApi,
  articlePage,
}) => {
  const { slug, title } = await seedArticle(otherApi.articles);
  const older = await seedComment(otherApi.comments, slug);
  const body = uniqueCommentBody();
  await articlePage.goto(slug);
  await expect(articlePage.title).toHaveText(title);
  await expect(articlePage.comment(older.body)).toBeVisible();

  await articlePage.postComment(body);

  // Only the order right after posting: after a reload the list is oldest first (known quirk K5).
  await expect(articlePage.commentTexts).toHaveText([body, older.body]);
  await expect(articlePage.commentBox).toHaveValue('');
  expect((await listComments(api, slug)).map((c) => c.body).sort()).toEqual(
    [body, older.body].sort(),
  );
  await expect(authenticatedPage).toHaveURL(`/article/${slug}`);
});

test('an empty comment shows that the body is required and adds nothing', async ({
  authenticatedPage,
  api,
  otherApi,
  articlePage,
}) => {
  const { slug, title } = await seedArticle(otherApi.articles);
  await articlePage.goto(slug);
  await expect(articlePage.title).toHaveText(title);

  await articlePage.postComment('');

  await expect(articlePage.commentErrors()).toHaveText(["body can't be blank"]);
  await expect(articlePage.commentTexts).toHaveCount(0);
  expect(await listComments(api, slug)).toEqual([]);
  await expect(authenticatedPage).toHaveURL(`/article/${slug}`);
});

test("only the comment's author sees its delete icon", async ({
  authenticatedPage,
  api,
  otherApi,
  articlePage,
}) => {
  const { slug, title } = await seedArticle(otherApi.articles);
  const own = await seedComment(api.comments, slug);
  const others = await seedComment(otherApi.comments, slug);

  await articlePage.goto(slug);

  await expect(authenticatedPage).toHaveURL(`/article/${slug}`);
  await expect(articlePage.title).toHaveText(title);
  await expect(articlePage.comment(own.body)).toBeVisible();
  await expect(articlePage.comment(others.body)).toBeVisible();
  await expect(articlePage.commentDeleteIcon(own.body)).toBeVisible();
  await expect(articlePage.commentDeleteIcon(others.body)).toHaveCount(0);
});

test('a comment containing HTML is shown as plain text', async ({ page, api, articlePage }) => {
  const { slug, title } = await seedArticle(api.articles);
  const body = `<b>${uniqueCommentBody()}</b>`;
  await seedComment(api.comments, slug, body);

  await articlePage.goto(slug);

  await expect(articlePage.title).toHaveText(title);
  await expect(articlePage.comment(body)).toBeVisible();
  await expect(articlePage.comment(body).locator('b')).toHaveCount(0);
  await expect(page).toHaveURL(`/article/${slug}`);
});
