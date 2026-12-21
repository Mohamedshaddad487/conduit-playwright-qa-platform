import { expect, test } from '../../src/fixtures';

test(
  'tags endpoint returns 200 with a list of tags',
  { tag: '@critical' },
  async ({ anonymousApi }) => {
    const response = await anonymousApi.tags.list();

    expect(response.status()).toBe(200);
    const body = await response.json();
    expect(Array.isArray(body.tags)).toBe(true);
  },
);
