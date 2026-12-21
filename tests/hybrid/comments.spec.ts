import { expect, test } from '../../src/fixtures';
import { seedArticle } from '../../src/data/articles';
import { uniqueCommentBody } from '../../src/data/comments';
import type { CommentEnvelope, CommentsEnvelope } from '../../src/types/api';

test('a comment posted in the UI is listed through the API', async ({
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

  await articlePage.postComment(body);

  await expect(articlePage.comment(body)).toBeVisible();
  await expect(articlePage.commentBox).toHaveValue('');
  const response = await api.comments.list(slug);
  expect(response.status()).toBe(200);
  const { comments } = (await response.json()) as CommentsEnvelope;
  expect(comments.map((c) => [c.body, c.author.username])).toEqual([[body, testUser.username]]);
  await expect(authenticatedPage).toHaveURL(`/article/${slug}`);
});

test('a comment deleted in the UI is no longer listed through the API', async ({
  authenticatedPage,
  api,
  otherApi,
  articlePage,
}) => {
  const { slug } = await seedArticle(otherApi.articles);
  const added = await api.comments.add(slug, uniqueCommentBody());
  expect(added.status()).toBe(201);
  const { comment } = (await added.json()) as CommentEnvelope;
  await articlePage.goto(slug);
  await expect(articlePage.comment(comment.body)).toBeVisible();

  await articlePage.deleteComment(comment.body);

  await expect(articlePage.comment(comment.body)).toBeHidden();
  await expect
    .poll(async () => {
      const { comments } = (await (await api.comments.list(slug)).json()) as CommentsEnvelope;
      return comments.map((c) => c.id);
    })
    .not.toContain(comment.id);
  await expect(authenticatedPage).toHaveURL(`/article/${slug}`);
});
