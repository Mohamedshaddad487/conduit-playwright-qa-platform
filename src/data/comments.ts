import { randomUUID } from 'node:crypto';

/** A comment body unique to one call, so a test finds only its own comment. */
export function uniqueCommentBody(): string {
  return `Comment ${randomUUID()}`;
}
