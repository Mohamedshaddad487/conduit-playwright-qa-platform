import { randomUUID } from 'node:crypto';
import type { NewUser } from '../types/api';

/** Credentials unique to one call, so parallel tests never share an account. */
export function uniqueNewUser(): NewUser {
  const id = randomUUID().replaceAll('-', '');
  return {
    username: `user_${id.slice(0, 16)}`,
    email: `user_${id.slice(0, 16)}@example.test`,
    password: `pw-${id}`,
  };
}
