import { expect, test } from '../../src/fixtures';
import { seedArticle } from '../../src/data/articles';
import { uniqueCommentBody } from '../../src/data/comments';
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
