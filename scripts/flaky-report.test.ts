import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterEach, beforeEach, describe, test } from 'node:test';

const script = join(import.meta.dirname, 'flaky-report.ts');

let dir: string;
let summaryFile: string;

beforeEach(() => {
  dir = mkdtempSync(join(tmpdir(), 'flaky-report-'));
  summaryFile = join(dir, 'summary.md');
});

afterEach(() => {
  rmSync(dir, { recursive: true, force: true });
});

type Status = 'expected' | 'unexpected' | 'flaky' | 'skipped';

function report(tests: { title: string; file: string; project: string; status: Status }[]) {
  return {
    suites: tests.map((t) => ({
      title: t.file,
      file: t.file,
      specs: [
        {
          title: t.title,
          file: t.file,
          tests: [{ projectName: t.project, status: t.status, results: [] }],
        },
      ],
    })),
  };
}

function run(reportPath: string) {
  writeFileSync(summaryFile, '');
  const result = spawnSync(process.execPath, [script, reportPath], {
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

describe('flaky-report', () => {
  test('warns and lists each test that passed only on retry, and exits 0', () => {
    const path = write(
      'results.json',
      JSON.stringify(
        report([
          { title: 'logs in', file: 'auth.spec.ts', project: 'ui', status: 'flaky' },
          {
            title: 'creates article',
            file: 'articles.spec.ts',
            project: 'hybrid',
            status: 'flaky',
          },
          { title: 'lists tags', file: 'tags.spec.ts', project: 'api', status: 'expected' },
        ]),
      ),
    );

    const result = run(path);

    assert.equal(result.status, 0);
    assert.match(result.stdout, /^::warning::.*2 flaky tests/m);
    assert.match(result.summary, /2 flaky/);
    assert.match(result.summary, /logs in/);
    assert.match(result.summary, /creates article/);
    assert.doesNotMatch(result.summary, /lists tags/);
  });

  test('counts nested suites', () => {
    const nested = {
      suites: [
        {
          title: 'outer',
          suites: [
            {
              title: 'inner',
              specs: [
                {
                  title: 'deep test',
                  file: 'deep.spec.ts',
                  tests: [{ projectName: 'ui', status: 'flaky', results: [] }],
                },
              ],
            },
          ],
        },
      ],
    };

    const result = run(write('results.json', JSON.stringify(nested)));

    assert.equal(result.status, 0);
    assert.match(result.stdout, /1 flaky test\b/);
    assert.match(result.summary, /deep test/);
  });

  test('emits no warning when nothing is flaky, and exits 0', () => {
    const path = write(
      'results.json',
      JSON.stringify(
        report([
          { title: 'a', file: 'a.spec.ts', project: 'ui', status: 'expected' },
          { title: 'b', file: 'b.spec.ts', project: 'ui', status: 'unexpected' },
          { title: 'c', file: 'c.spec.ts', project: 'ui', status: 'skipped' },
        ]),
      ),
    );

    const result = run(path);

    assert.equal(result.status, 0);
    assert.doesNotMatch(result.stdout, /::warning::/);
    assert.match(result.summary, /No flaky tests/);
  });

  test('a missing report does not fail the job', () => {
    const result = run(join(dir, 'does-not-exist.json'));

    assert.equal(result.status, 0);
    assert.match(result.stdout, /::warning::.*report/i);
    assert.match(result.summary, /not found|missing/i);
  });

  test('a report without suites warns instead of claiming no flaky tests', () => {
    const result = run(write('results.json', '{}'));

    assert.equal(result.status, 0);
    assert.match(result.stdout, /::warning::/);
    assert.doesNotMatch(result.summary, /No flaky tests/);
  });

  test('an empty or malformed report does not fail the job', () => {
    for (const content of ['', '{not json', '{}']) {
      const result = run(write('results.json', content));
      assert.equal(result.status, 0, `exit status for ${JSON.stringify(content)}`);
    }
  });

  test('prints the summary to stdout when no step summary file is set', () => {
    const path = write(
      'results.json',
      JSON.stringify(report([{ title: 'x', file: 'x.spec.ts', project: 'ui', status: 'flaky' }])),
    );
    const env = { ...process.env };
    delete env.GITHUB_STEP_SUMMARY;

    const result = spawnSync(process.execPath, [script, path], { encoding: 'utf8', env });

    assert.equal(result.status, 0);
    assert.match(result.stdout, /Flaky tests/);
  });
});
