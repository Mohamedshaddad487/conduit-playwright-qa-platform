import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { join } from 'node:path';
import { describe, test } from 'node:test';

const script = join(import.meta.dirname, 'stress-inputs.ts');

function run(env: Record<string, string | undefined>) {
  const base: NodeJS.ProcessEnv = { ...process.env };
  delete base.REPEAT_EACH;
  delete base.WORKERS;
  return spawnSync(process.execPath, [script], { encoding: 'utf8', env: { ...base, ...env } });
}

describe('stress-inputs', () => {
  test('accepts positive integers', () => {
    assert.equal(run({ REPEAT_EACH: '5', WORKERS: '2' }).status, 0);
    assert.equal(run({ REPEAT_EACH: '999', WORKERS: '1' }).status, 0);
  });

  test('rejects non-integers, zero, negatives, leading zeros, blanks and unset values', () => {
    for (const bad of ['abc', '0', '-1', '2.5', '05', '', ' 5', '5; echo hi', '1000', '$(id)']) {
      assert.equal(run({ REPEAT_EACH: bad, WORKERS: '2' }).status, 1, `REPEAT_EACH=${bad}`);
      assert.equal(run({ REPEAT_EACH: '5', WORKERS: bad }).status, 1, `WORKERS=${bad}`);
    }
    assert.equal(run({ WORKERS: '2' }).status, 1);
  });

  test('names the bad input but never echoes its value', () => {
    const result = run({ REPEAT_EACH: '::error::injected', WORKERS: '2' });
    assert.match(result.stdout, /REPEAT_EACH must be a positive integer/);
    assert.doesNotMatch(result.stdout, /injected/);
  });
});
