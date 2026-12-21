import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { existsSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterEach, beforeEach, describe, test } from 'node:test';

const script = join(import.meta.dirname, 'ensure-signing-key.ts');

let dir: string;
let envFile: string;

beforeEach(() => {
  dir = mkdtempSync(join(tmpdir(), 'signing-key-'));
  envFile = join(dir, '.env');
});

afterEach(() => {
  rmSync(dir, { recursive: true, force: true });
});

function run() {
  return spawnSync(process.execPath, [script, envFile], { encoding: 'utf8' });
}

function keyIn(content: string): string {
  const match = /^Jwt__SigningKey=(.+)$/m.exec(content);
  assert.ok(match?.[1], 'expected a non-empty Jwt__SigningKey line');
  return match[1];
}

describe('ensure-signing-key', () => {
  test('creates the env file with a random base64 key when it is missing', () => {
    const result = run();

    assert.equal(result.status, 0);
    const key = keyIn(readFileSync(envFile, 'utf8'));
    assert.ok(Buffer.from(key, 'base64').length >= 32, 'key decodes to at least 32 bytes');
    assert.equal(Buffer.from(key, 'base64').toString('base64'), key, 'key is valid base64');
  });

  test('never prints the key', () => {
    const result = run();
    const key = keyIn(readFileSync(envFile, 'utf8'));

    assert.equal(result.status, 0);
    assert.ok(!result.stdout.includes(key));
    assert.ok(!result.stderr.includes(key));
  });

  test('adds the missing trailing newline before appending and leaves other lines alone', () => {
    writeFileSync(envFile, 'API_URL=http://localhost:8080\nBASE_URL=http://localhost:4200');

    const result = run();

    assert.equal(result.status, 0);
    const lines = readFileSync(envFile, 'utf8').split('\n');
    assert.deepEqual(lines.slice(0, 2), [
      'API_URL=http://localhost:8080',
      'BASE_URL=http://localhost:4200',
    ]);
    assert.match(lines[2] ?? '', /^Jwt__SigningKey=.+/);
  });

  test('does not add a blank line when the file already ends with a newline', () => {
    writeFileSync(envFile, 'API_URL=http://localhost:8080\n');

    run();

    const lines = readFileSync(envFile, 'utf8').split('\n');
    assert.equal(lines[0], 'API_URL=http://localhost:8080');
    assert.match(lines[1] ?? '', /^Jwt__SigningKey=.+/);
    assert.equal(lines[2], '');
  });

  test('leaves the file byte-for-byte unchanged when a key is already present', () => {
    const original = 'A=1\nJwt__SigningKey=existing-key-value\nB=2';
    writeFileSync(envFile, original);

    const result = run();

    assert.equal(result.status, 0);
    assert.equal(readFileSync(envFile, 'utf8'), original);
  });

  test('keeps the same key across repeated runs', () => {
    run();
    const first = readFileSync(envFile, 'utf8');
    run();

    assert.equal(readFileSync(envFile, 'utf8'), first);
  });

  test('fills in an empty Jwt__SigningKey line copied from .env.example, in place', () => {
    writeFileSync(envFile, 'A=1\nJwt__SigningKey=\nB=2\n');

    const result = run();

    assert.equal(result.status, 0);
    const lines = readFileSync(envFile, 'utf8').split('\n');
    assert.equal(lines[0], 'A=1');
    assert.match(lines[1] ?? '', /^Jwt__SigningKey=.+/);
    assert.equal(lines[2], 'B=2');
    assert.equal(lines.filter((l) => l.startsWith('Jwt__SigningKey=')).length, 1);
  });

  test('exits non-zero and creates nothing when the path cannot be written', () => {
    envFile = join(dir, 'no-such-folder', '.env');

    const result = run();

    assert.notEqual(result.status, 0);
    assert.ok(!existsSync(envFile));
  });

  test('keeps CRLF line endings consistent when appending and when filling an empty key', () => {
    writeFileSync(envFile, 'A=1\r\nB=2');
    run();
    const appended = readFileSync(envFile, 'utf8');
    assert.ok(!/[^\r]\n/.test(appended), 'no bare LF in a CRLF file');
    assert.match(appended, /^A=1\r\nB=2\r\nJwt__SigningKey=.+\r\n$/);

    writeFileSync(envFile, 'A=1\r\nJwt__SigningKey=\r\nB=2\r\n');
    run();
    const filled = readFileSync(envFile, 'utf8');
    assert.ok(!/[^\r]\n/.test(filled), 'no bare LF in a CRLF file');
    assert.match(filled, /^A=1\r\nJwt__SigningKey=.+\r\nB=2\r\n$/);
  });
});
