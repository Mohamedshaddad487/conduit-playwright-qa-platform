import { randomUUID } from 'node:crypto';
import type { CommentsClient } from '../clients/comments-client';
import type { Comment, CommentEnvelope } from '../types/api';

/** A comment body unique to one call, so a test finds only its own comment. */
export function uniqueCommentBody(): string {
  return `Comment ${randomUUID()}`;
}

/**
 * Seeds a comment through the API for tests whose subject is something else; throws if the API
 * does not create it. API tests about adding comments call the client and assert instead.
 */
export async function seedComment(
  comments: CommentsClient,
  slug: string,
  body: string = uniqueCommentBody(),
): Promise<Comment> {
  const response = await comments.add(slug, body);
  if (response.status() !== 201) {
    throw new Error(`Seeding a comment failed with status ${response.status()}`);
  }
  return ((await response.json()) as CommentEnvelope).comment;
}
