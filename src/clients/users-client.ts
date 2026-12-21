import type { APIRequestContext, APIResponse } from '@playwright/test';
import type { LoginCredentials, NewUser } from '../types/api';

/** The users resource. Returns raw responses; assertions stay in the tests. */
export class UsersClient {
  constructor(private readonly request: APIRequestContext) {}

  register(user: NewUser): Promise<APIResponse> {
    return this.request.post('/api/users', { data: { user } });
  }

  login(credentials: LoginCredentials): Promise<APIResponse> {
    return this.request.post('/api/users/login', { data: { user: credentials } });
  }
}
