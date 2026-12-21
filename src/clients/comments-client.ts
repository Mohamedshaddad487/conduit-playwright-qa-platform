import type { APIRequestContext, APIResponse } from '@playwright/test';

/** The comments on one article. Returns raw responses; assertions stay in the tests. */
export class CommentsClient {
  constructor(private readonly request: APIRequestContext) {}

  add(slug: string, body: string): Promise<APIResponse> {
    return this.request.post(`/api/articles/${encodeURIComponent(slug)}/comments`, {
      data: { comment: { body } },
    });
  }

  list(slug: string): Promise<APIResponse> {
    return this.request.get(`/api/articles/${encodeURIComponent(slug)}/comments`);
  }

  delete(slug: string, id: number): Promise<APIResponse> {
    return this.request.delete(`/api/articles/${encodeURIComponent(slug)}/comments/${id}`);
  }
}
