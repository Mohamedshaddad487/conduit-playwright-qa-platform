import type { APIRequestContext, APIResponse } from '@playwright/test';
import type { ArticleListQuery, ArticleUpdate, NewArticle } from '../types/api';

/** The articles resource. Returns raw responses; assertions stay in the tests. */
export class ArticlesClient {
  constructor(private readonly request: APIRequestContext) {}

  create(article: NewArticle): Promise<APIResponse> {
    return this.request.post('/api/articles', { data: { article } });
  }

  /** Posts the given request body as is, for tests of the API's validation of its shape. */
  createRaw(data: unknown): Promise<APIResponse> {
    return this.request.post('/api/articles', { data });
  }

  get(slug: string): Promise<APIResponse> {
    return this.request.get(`/api/articles/${encodeURIComponent(slug)}`);
  }

  update(slug: string, article: ArticleUpdate): Promise<APIResponse> {
    return this.request.put(`/api/articles/${encodeURIComponent(slug)}`, { data: { article } });
  }

  delete(slug: string): Promise<APIResponse> {
    return this.request.delete(`/api/articles/${encodeURIComponent(slug)}`);
  }

  /** Favorites the article as the user the request's token belongs to. */
  favorite(slug: string): Promise<APIResponse> {
    return this.request.post(`/api/articles/${encodeURIComponent(slug)}/favorite`);
  }

  unfavorite(slug: string): Promise<APIResponse> {
    return this.request.delete(`/api/articles/${encodeURIComponent(slug)}/favorite`);
  }

  /**
   * The global feed, newest first, narrowed by the given filters. Raw string values are for
   * tests of the API's own validation of the query, for example a non-numeric `limit`.
   */
  list(query: ArticleListQuery | Record<string, string> = {}): Promise<APIResponse> {
    return this.request.get('/api/articles', { params: { ...query } });
  }

  /** Your Feed: articles by the authors the request's user follows, newest first. */
  feed(query: Pick<ArticleListQuery, 'limit' | 'offset'> = {}): Promise<APIResponse> {
    return this.request.get('/api/articles/feed', { params: { ...query } });
  }
}
