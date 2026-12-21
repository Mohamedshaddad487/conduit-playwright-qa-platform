import type { APIRequestContext, APIResponse } from '@playwright/test';
import type { LoginCredentials, NewUser, UserUpdate } from '../types/api';

/** The users resource. Returns raw responses; assertions stay in the tests. */
export class UsersClient {
  constructor(private readonly request: APIRequestContext) {}

  register(user: NewUser): Promise<APIResponse> {
    return this.request.post('/api/users', { data: { user } });
  }

  /**
   * Posts the given body as JSON, as is, for tests of the API's validation of its shape. A string
   * is sent as raw JSON text, for example a malformed one.
   */
  registerRaw(body: unknown): Promise<APIResponse> {
    return this.request.post('/api/users', {
      data: body,
      headers: { 'Content-Type': 'application/json' },
    });
  }

  login(credentials: LoginCredentials): Promise<APIResponse> {
    return this.request.post('/api/users/login', { data: { user: credentials } });
  }

  /** The user the request's token belongs to. */
  current(): Promise<APIResponse> {
    return this.request.get('/api/user');
  }

  /**
   * Updates the user the request's token belongs to. Raw values, `null` included, are for tests
   * of the API's own validation of the update.
   */
  update(user: UserUpdate | Record<string, string | null>): Promise<APIResponse> {
    return this.request.put('/api/user', { data: { user } });
  }
}
