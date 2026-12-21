import type { APIRequestContext, APIResponse } from '@playwright/test';

/** The tags resource. Returns raw responses; assertions stay in the tests. */
export class TagsClient {
  constructor(private readonly request: APIRequestContext) {}

  list(): Promise<APIResponse> {
    return this.request.get('/api/tags');
  }
}
