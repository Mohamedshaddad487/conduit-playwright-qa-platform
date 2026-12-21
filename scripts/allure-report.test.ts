import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterEach, beforeEach, describe, test } from 'node:test';

const script = join(import.meta.dirname, 'allure-report.ts');

let dir: string;
let resultsDir: string;
let outDir: string;

beforeEach(() => {
  dir = mkdtempSync(join(tmpdir(), 'allure-report-'));
  resultsDir = join(dir, 'allure-results');
  outDir = join(dir, 'allure-report');
});

afterEach(() => {
  rmSync(dir, { recursive: true, force: true });
});

function writeResult(): void {
  mkdirSync(resultsDir);
  writeFileSync(
    join(resultsDir, 'a1b2c3d4-0000-4000-8000-000000000001-result.json'),
    JSON.stringify({
      uuid: 'a1b2c3d4-0000-4000-8000-000000000001',
      historyId: 'h1',
      name: 'example',
      fullName: 'example',
      status: 'passed',
      stage: 'finished',
      start: 1,
      stop: 2,
    }),
  );
}

function readIndex(): string {
  return readFileSync(join(outDir, 'index.html'), 'utf8');
}

function run(env: Record<string, string> = {}) {
  return spawnSync(process.execPath, [script, resultsDir, outDir], {
    encoding: 'utf8',
    env: { ...process.env, ALLURE_FORCE_FAILURE: '', ...env },
  });
}

describe('allure-report', () => {
  test('generates the report from the results folder without a warning', () => {
    writeResult();
    const result = run();
    assert.equal(result.status, 0);
    assert.doesNotMatch(result.stdout, /::warning::/);
    const index = readIndex();
    assert.match(index, /<html/i);
    assert.doesNotMatch(index, /generation failed/i);
  });

  test('a forced failure warns, writes a placeholder page and still exits 0', () => {
    writeResult();
    const result = run({ ALLURE_FORCE_FAILURE: '1' });
    assert.equal(result.status, 0);
    assert.match(result.stdout, /::warning::.*Allure/);
    assert.match(
      readFileSync(join(outDir, 'index.html'), 'utf8'),
      /Allure report generation failed/,
    );
  });

  test('a missing results folder warns, writes the placeholder and exits 0', () => {
    const result = run();
    assert.equal(result.status, 0);
    assert.match(result.stdout, /::warning::.*Allure/);
    assert.ok(existsSync(join(outDir, 'index.html')));
    assert.match(
      readFileSync(join(outDir, 'index.html'), 'utf8'),
      /Allure report generation failed/,
    );
  });
});
