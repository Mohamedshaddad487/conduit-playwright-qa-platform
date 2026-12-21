import type { APIRequestContext, APIResponse } from '@playwright/test';
import type { ArticleUpdate, NewArticle } from '../types/api';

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
}
