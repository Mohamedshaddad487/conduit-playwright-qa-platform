import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterEach, beforeEach, describe, test } from 'node:test';

const script = join(import.meta.dirname, 'run-report.ts');

let dir: string;
let summaryFile: string;

beforeEach(() => {
  dir = mkdtempSync(join(tmpdir(), 'run-report-'));
  summaryFile = join(dir, 'summary.md');
});

afterEach(() => {
  rmSync(dir, { recursive: true, force: true });
});

type Status = 'expected' | 'unexpected' | 'flaky' | 'skipped';

// One spec per title; each status is one run (one entry in `tests`, as with --repeat-each).
function report(
  specs: { title: string; project?: string; line?: number; runs: Status[] }[],
  errors: unknown[] = [],
) {
  return {
    suites: [
      {
        title: 'a.spec.ts',
        file: 'a.spec.ts',
        specs: specs.map((s) => ({
          title: s.title,
          file: 'a.spec.ts',
          line: s.line,
          tests: s.runs.map((status) => ({ projectName: s.project ?? 'ui', status, results: [] })),
        })),
      },
    ],
    errors,
  };
}

function run(mode: string, reportPath: string) {
  writeFileSync(summaryFile, '');
  const result = spawnSync(process.execPath, [script, mode, reportPath], {
    encoding: 'utf8',
    env: { ...process.env, GITHUB_STEP_SUMMARY: summaryFile },
  });
  return { ...result, summary: readFileSync(summaryFile, 'utf8') };
}

function write(name: string, content: string): string {
  const path = join(dir, name);
  writeFileSync(path, content);
  return path;
}

describe('run-report stress', () => {
  test('lists a test that failed at least once with its counts, warns, and exits 0', () => {
    const path = write(
      'r.json',
      JSON.stringify(
        report([
          { title: 'steady', runs: ['expected', 'expected', 'expected'] },
          { title: 'wobbly', runs: ['expected', 'unexpected', 'expected'] },
        ]),
      ),
    );
    const result = run('stress', path);
    assert.equal(result.status, 0);
    assert.match(result.stdout, /::warning title=Stress run::1 quarantine candidate failed/);
    assert.match(result.summary, /\| ui › a\.spec\.ts › wobbly \| 1 \| 3 \|/);
    assert.doesNotMatch(result.summary, /steady/);
  });

  test('keeps same-titled tests on different lines apart', () => {
    const path = write(
      'r.json',
      JSON.stringify(
        report([
          { title: 'same', line: 3, runs: ['expected', 'expected'] },
          { title: 'same', line: 9, runs: ['unexpected', 'expected'] },
        ]),
      ),
    );
    const result = run('stress', path);
    assert.match(result.summary, /a\.spec\.ts:9 . same \| 1 \| 2 \|/);
    assert.doesNotMatch(result.summary, /a\.spec\.ts:3/);
  });

  test('stays green with a notice when nothing failed', () => {
    const path = write(
      'r.json',
      JSON.stringify(report([{ title: 't', runs: ['expected', 'expected'] }])),
    );
    const result = run('stress', path);
    assert.equal(result.status, 0);
    assert.match(result.summary, /No quarantine candidates/);
  });

  test('exits 1 when the report is missing', () => {
    const result = run('stress', join(dir, 'missing.json'));
    assert.equal(result.status, 1);
    assert.match(result.stdout, /::error/);
  });

  test('exits 1 on malformed JSON and on a non-report object', () => {
    assert.equal(run('stress', write('bad.json', '{not json')).status, 1);
    assert.equal(run('stress', write('obj.json', '{}')).status, 1);
  });

  test('exits 1 when the report has zero tests (a filter that selects nothing)', () => {
    const result = run('stress', write('r.json', JSON.stringify(report([]))));
    assert.equal(result.status, 1);
    assert.match(result.summary, /zero tests/);
  });

  test('exits 1 when every run was skipped', () => {
    const path = write('r.json', JSON.stringify(report([{ title: 't', runs: ['skipped'] }])));
    assert.equal(run('stress', path).status, 1);
  });

  test('exits 1 when the report has global errors', () => {
    const path = write(
      'r.json',
      JSON.stringify(report([{ title: 't', runs: ['expected'] }], [{ message: 'boom' }])),
    );
    assert.equal(run('stress', path).status, 1);
  });

  test('escapes pipes in titles so the table stays intact', () => {
    const path = write(
      'r.json',
      JSON.stringify(report([{ title: 'a | b', runs: ['unexpected'] }])),
    );
    assert.match(run('stress', path).summary, /a \\\| b/);
  });
});

describe('run-report quarantine', () => {
  test('warns with a notice and exits 0 when no test is quarantined', () => {
    const result = run('quarantine', write('r.json', JSON.stringify(report([]))));
    assert.equal(result.status, 0);
    assert.match(
      result.stdout,
      /::warning title=Quarantine \(non-blocking\)::No quarantined tests/,
    );
    assert.match(result.summary, /No quarantined tests/);
  });

  test('warns and exits 0 even when quarantined tests fail', () => {
    const path = write(
      'r.json',
      JSON.stringify(
        report([
          { title: 'q1', runs: ['unexpected'] },
          { title: 'q2', runs: ['expected'] },
        ]),
      ),
    );
    const result = run('quarantine', path);
    assert.equal(result.status, 0);
    assert.match(result.stdout, /2 quarantined tests ran: 1 still failing/);
    assert.match(result.summary, /\| ui › a\.spec\.ts › q1 \| 1 \| 1 \|/);
  });

  test('does not call a run with global errors "no quarantined tests"', () => {
    const result = run(
      'quarantine',
      write('r.json', JSON.stringify(report([], [{ message: 'boom' }]))),
    );
    assert.equal(result.status, 0);
    assert.match(result.stdout, /global error/);
    assert.doesNotMatch(result.summary, /No quarantined tests/);
  });

  test('warns and exits 0 when the report is missing', () => {
    const result = run('quarantine', join(dir, 'missing.json'));
    assert.equal(result.status, 0);
    assert.match(result.stdout, /::warning/);
  });
});

test('run-report rejects an unknown mode', () => {
  assert.equal(run('nope', join(dir, 'x.json')).status, 2);
});
