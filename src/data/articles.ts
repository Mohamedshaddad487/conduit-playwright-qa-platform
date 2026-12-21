import { randomUUID } from 'node:crypto';
import type { NewArticle } from '../types/api';

/** An article whose title is unique to one call, so parallel tests never match each other's. */
export function uniqueNewArticle(): NewArticle {
  return {
    title: `Article ${randomUUID()}`,
    description: 'A short description',
    body: 'The article body.',
  };
}

/** A tag unique to one call, so a test can filter any list down to its own articles. */
export function uniqueTag(): string {
  return `tag-${randomUUID().slice(0, 13)}`;
}
