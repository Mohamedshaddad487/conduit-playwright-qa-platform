import { randomUUID } from 'node:crypto';
import type { ArticlesClient } from '../clients/articles-client';
import type { Article, ArticleEnvelope, NewArticle } from '../types/api';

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

/**
 * Seeds an article through the API for tests whose subject is something else; throws if the API
 * does not create it. API tests about creating articles call the client and assert instead.
 */
export async function seedArticle(
  articles: ArticlesClient,
  article: NewArticle = uniqueNewArticle(),
): Promise<Article> {
  const response = await articles.create(article);
  if (response.status() !== 201) {
    throw new Error(`Seeding an article failed with status ${response.status()}`);
  }
  return ((await response.json()) as ArticleEnvelope).article;
}

/**
 * Seeds `count` unique articles one after another, each with the given tags, and returns them
 * oldest first. Sequential on purpose: lists are ordered by creation time, newest first.
 */
export async function seedArticlesInOrder(
  articles: ArticlesClient,
  count: number,
  tagList: string[] = [],
): Promise<Article[]> {
  const seeded: Article[] = [];
  for (let i = 0; i < count; i++) {
    seeded.push(await seedArticle(articles, { ...uniqueNewArticle(), tagList }));
  }
  return seeded;
}
