import type { APIRequestContext, APIResponse } from '@playwright/test';

/** The profiles resource, including follows. Returns raw responses; assertions stay in the tests. */
export class ProfilesClient {
  constructor(private readonly request: APIRequestContext) {}

  /** A profile; `following` is seen from the user the request's token belongs to. */
  get(username: string): Promise<APIResponse> {
    return this.request.get(`/api/profiles/${encodeURIComponent(username)}`);
  }

  follow(username: string): Promise<APIResponse> {
    return this.request.post(`/api/profiles/${encodeURIComponent(username)}/follow`);
  }

  unfollow(username: string): Promise<APIResponse> {
    return this.request.delete(`/api/profiles/${encodeURIComponent(username)}/follow`);
  }
}
