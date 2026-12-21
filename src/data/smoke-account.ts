import type { LoginCredentials } from '../types/api';

/**
 * The smoke account's credentials, or undefined when either is missing. An empty string counts as
 * missing: GitHub passes an unset secret (and every fork pull request) as an empty string.
 */
export function smokeCredentials(
  env: NodeJS.ProcessEnv = process.env,
): LoginCredentials | undefined {
  const email = env.SMOKE_USER_EMAIL;
  const password = env.SMOKE_USER_PASSWORD;
  return email && password ? { email, password } : undefined;
}
