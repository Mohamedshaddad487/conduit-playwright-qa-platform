import { expect, test } from '../../src/fixtures';

// TEMPORARY evidence for #11. Removed by the next commit; never merged.
test('temporary: always fails', () => {
  expect(1).toBe(2);
});

test('temporary: passes only on retry', ({}, testInfo) => {
  expect(testInfo.retry).toBeGreaterThan(0);
});
