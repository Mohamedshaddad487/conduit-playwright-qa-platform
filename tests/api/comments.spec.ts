import { expect, test } from '../../src/fixtures';
import type { ApiClients } from '../../src/fixtures';
import { seedArticle, uniqueTag } from '../../src/data/articles';
import { seedComment, uniqueCommentBody } from '../../src/data/comments';
import type { CommentEnvelope, CommentsEnvelope, ErrorsEnvelope } from '../../src/types/api';

/** The ids of an article's comments, in the order the API lists them. */
async function commentIds(comments: ApiClients['comments'], slug: string): Promise<number[]> {
  const response = await comments.list(slug);
  expect(response.status()).toBe(200);
  return ((await response.json()) as CommentsEnvelope).comments.map((c) => c.id);
}

/** A slug no article has. */
function unknownSlug(): string {
  return `no-such-article-${uniqueTag()}`;
}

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
  const comment = await seedComment(api.comments, slug);

  const response = await api.comments.delete(slug, comment.id);

  expect(response.status()).toBe(204);
  const listed = await api.comments.list(slug);
  expect(listed.status()).toBe(200);
  const { comments } = (await listed.json()) as CommentsEnvelope;
  expect(comments.map((c) => c.id)).not.toContain(comment.id);
});

test("deleting another user's comment returns 403 and leaves it listed", async ({
  api,
  otherApi,
}) => {
  const { slug } = await seedArticle(api.articles);
  const comment = await seedComment(otherApi.comments, slug);

  const response = await api.comments.delete(slug, comment.id);

  expect(response.status()).toBe(403);
  const listed = await api.comments.list(slug);
  expect(listed.status()).toBe(200);
  const { comments } = (await listed.json()) as CommentsEnvelope;
  expect(comments.map((c) => c.id)).toContain(comment.id);
});

test('adding a comment without a token returns 401 and adds nothing', async ({
  api,
  anonymousApi,
}) => {
  const { slug } = await seedArticle(api.articles);

  const response = await anonymousApi.comments.add(slug, uniqueCommentBody());

  expect(response.status()).toBe(401);
  expect(await commentIds(api.comments, slug)).toEqual([]);
});

test('a blank or whitespace-only comment body returns 422 and adds nothing', async ({ api }) => {
  const { slug } = await seedArticle(api.articles);

  for (const body of ['', '   ']) {
    const response = await api.comments.add(slug, body);

    expect(response.status(), JSON.stringify(body)).toBe(422);
    expect(((await response.json()) as ErrorsEnvelope).errors, JSON.stringify(body)).toEqual({
      body: ["can't be blank"],
    });
  }
  expect(await commentIds(api.comments, slug)).toEqual([]);
});

test('adding a comment to an unknown article returns 404', async ({ api }) => {
  const response = await api.comments.add(unknownSlug(), uniqueCommentBody());

  expect(response.status()).toBe(404);
  expect(((await response.json()) as ErrorsEnvelope).errors).toEqual({ article: ['not found'] });
});

test('an article without comments lists none, and comments are listed oldest first', async ({
  api,
  otherApi,
  anonymousApi,
}) => {
  const { slug } = await seedArticle(api.articles);
  expect(await commentIds(anonymousApi.comments, slug)).toEqual([]);
  const first = await seedComment(api.comments, slug);
  const second = await seedComment(otherApi.comments, slug);

  const ids = await commentIds(anonymousApi.comments, slug);

  // K5: the page shows a new comment on top, but the API lists oldest first.
  expect(ids).toEqual([first.id, second.id]);
});

test('listing the comments of an unknown article returns 404', async ({ anonymousApi }) => {
  const response = await anonymousApi.comments.list(unknownSlug());

  expect(response.status()).toBe(404);
  expect(((await response.json()) as ErrorsEnvelope).errors).toEqual({ article: ['not found'] });
});

test("only a comment's author may delete it, not the article's author", async ({
  api,
  otherApi,
}) => {
  const { slug } = await seedArticle(api.articles);
  const comment = await seedComment(otherApi.comments, slug);

  const byArticleAuthor = await api.comments.delete(slug, comment.id);

  expect(byArticleAuthor.status()).toBe(403);
  expect(await commentIds(api.comments, slug)).toEqual([comment.id]);
  const byCommentAuthor = await otherApi.comments.delete(slug, comment.id);
  expect(byCommentAuthor.status()).toBe(204);
  expect(await commentIds(api.comments, slug)).toEqual([]);
});

test('deleting a comment without a token returns 401 and leaves it listed', async ({
  api,
  anonymousApi,
}) => {
  const { slug } = await seedArticle(api.articles);
  const comment = await seedComment(api.comments, slug);

  const response = await anonymousApi.comments.delete(slug, comment.id);

  expect(response.status()).toBe(401);
  expect(await commentIds(api.comments, slug)).toEqual([comment.id]);
});

test('deleting an unknown comment id, or one from another article, returns 404', async ({
  api,
}) => {
  const { slug } = await seedArticle(api.articles);
  const other = await seedArticle(api.articles);
  const elsewhere = await seedComment(api.comments, other.slug);

  // The comment ids are integers; one this large is never reached on the test stack.
  for (const id of [2_000_000_000, elsewhere.id]) {
    const response = await api.comments.delete(slug, id);

    expect(response.status(), `id ${id}`).toBe(404);
    expect(((await response.json()) as ErrorsEnvelope).errors, `id ${id}`).toEqual({
      comment: ['not found'],
    });
  }
  expect(await commentIds(api.comments, other.slug)).toEqual([elsewhere.id]);
});

test('deleting a comment of an unknown article returns 404', async ({ api }) => {
  const { slug } = await seedArticle(api.articles);
  const comment = await seedComment(api.comments, slug);

  const response = await api.comments.delete(unknownSlug(), comment.id);

  expect(response.status()).toBe(404);
  expect(((await response.json()) as ErrorsEnvelope).errors).toEqual({ article: ['not found'] });
  expect(await commentIds(api.comments, slug)).toEqual([comment.id]);
});

test('deleting a comment with a non-numeric id returns 422', async ({ api }) => {
  const { slug } = await seedArticle(api.articles);

  const response = await api.comments.delete(slug, 'abc');

  expect(response.status()).toBe(422);
  const body = (await response.json()) as ErrorsEnvelope;
  expect(body.errors.id?.length).toBeGreaterThan(0);
});
