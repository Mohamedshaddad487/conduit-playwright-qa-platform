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
