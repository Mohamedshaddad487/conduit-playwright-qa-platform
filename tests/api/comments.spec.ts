import { expect, test } from '../../src/fixtures';
import { seedArticle } from '../../src/data/articles';
import { uniqueCommentBody } from '../../src/data/comments';
import type { CommentEnvelope, CommentsEnvelope } from '../../src/types/api';

test('adding a comment returns 201 with the comment and its author', async ({ api, testUser }) => {
  const { slug } = await seedArticle(api.articles);
  const body = uniqueCommentBody();

  const response = await api.comments.add(slug, body);

  expect(response.status()).toBe(201);
  const { comment } = (await response.json()) as CommentEnvelope;
  expect(comment.body).toBe(body);
  expect(comment.author.username).toBe(testUser.username);
});

test("an article's comments list the comments added to it", async ({
  api,
  otherApi,
  anonymousApi,
  testUser,
  otherUser,
}) => {
  const { slug } = await seedArticle(api.articles);
  const first = uniqueCommentBody();
  const second = uniqueCommentBody();
  expect((await api.comments.add(slug, first)).status()).toBe(201);
  expect((await otherApi.comments.add(slug, second)).status()).toBe(201);

  const response = await anonymousApi.comments.list(slug);

  expect(response.status()).toBe(200);
  const { comments } = (await response.json()) as CommentsEnvelope;
  expect(comments.map((c) => [c.body, c.author.username])).toEqual(
    expect.arrayContaining([
      [first, testUser.username],
      [second, otherUser.username],
    ]),
  );
  expect(comments).toHaveLength(2);
});

test('the author deletes a comment and it is no longer listed', async ({ api }) => {
  const { slug } = await seedArticle(api.articles);
  const added = await api.comments.add(slug, uniqueCommentBody());
  expect(added.status()).toBe(201);
  const { comment } = (await added.json()) as CommentEnvelope;

  const response = await api.comments.delete(slug, comment.id);

  expect(response.status()).toBe(204);
  const { comments } = (await (await api.comments.list(slug)).json()) as CommentsEnvelope;
  expect(comments.map((c) => c.id)).not.toContain(comment.id);
});

test("deleting another user's comment returns 403 and leaves it listed", async ({
  api,
  otherApi,
}) => {
  const { slug } = await seedArticle(api.articles);
  const added = await otherApi.comments.add(slug, uniqueCommentBody());
  expect(added.status()).toBe(201);
  const { comment } = (await added.json()) as CommentEnvelope;

  const response = await api.comments.delete(slug, comment.id);

  expect(response.status()).toBe(403);
  const { comments } = (await (await api.comments.list(slug)).json()) as CommentsEnvelope;
  expect(comments.map((c) => c.id)).toContain(comment.id);
});
