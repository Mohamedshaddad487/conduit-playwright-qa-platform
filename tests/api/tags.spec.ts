import { expect, test } from '../../src/fixtures';
import type { TagsEnvelope } from '../../src/types/api';

test(
  'tags endpoint returns 200 with a list of tags',
  { tag: '@critical' },
  async ({ anonymousApi }) => {
    const response = await anonymousApi.tags.list();

    expect(response.status()).toBe(200);
    const body = (await response.json()) as TagsEnvelope;
    expect(Array.isArray(body.tags)).toBe(true);
  },
);
