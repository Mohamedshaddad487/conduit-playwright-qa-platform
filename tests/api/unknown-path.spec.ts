import { expect, test } from '../../src/fixtures';

// No API client fits a path the API does not define, so this test sends its one request through
// Playwright's own request fixture, which the api project points at the API.
test('a path the API does not define returns 404', async ({ request }) => {
  const response = await request.get('/api/no-such-path');

  expect(response.status()).toBe(404);
  // Control: the same request context reaches the API, so the 404 is the API's answer.
  expect((await request.get('/api/tags')).status()).toBe(200);
});
