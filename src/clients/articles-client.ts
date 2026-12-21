import type { APIRequestContext, APIResponse } from '@playwright/test';
import type { NewArticle } from '../types/api';

/** The articles resource. Returns raw responses; assertions stay in the tests. */
export class ArticlesClient {
  constructor(private readonly request: APIRequestContext) {}

  create(article: NewArticle): Promise<APIResponse> {
    return this.request.post('/api/articles', { data: { article } });
  }
}
