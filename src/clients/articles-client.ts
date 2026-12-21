import type { APIRequestContext, APIResponse } from '@playwright/test';
import type { ArticleListQuery, ArticleUpdate, NewArticle } from '../types/api';

/** The articles resource. Returns raw responses; assertions stay in the tests. */
export class ArticlesClient {
  constructor(private readonly request: APIRequestContext) {}

  create(article: NewArticle): Promise<APIResponse> {
    return this.request.post('/api/articles', { data: { article } });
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

  /** The global feed, newest first, narrowed by the given filters. */
  list(query: ArticleListQuery = {}): Promise<APIResponse> {
    return this.request.get('/api/articles', { params: { ...query } });
  }

  /** Your Feed: articles by the authors the request's user follows, newest first. */
  feed(page: Pick<ArticleListQuery, 'limit' | 'offset'> = {}): Promise<APIResponse> {
    return this.request.get('/api/articles/feed', { params: { ...page } });
  }
}
