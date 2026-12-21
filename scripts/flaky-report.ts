// Counts tests that passed only on retry in a Playwright JSON report and reports them.
// Usage: node scripts/flaky-report.ts <report.json>
// Writes a markdown summary to $GITHUB_STEP_SUMMARY (stdout when unset) and a `::warning::` line to
// stdout. A pass-on-retry, a missing report and a malformed report never fail the job: always exit 0.
import { appendFileSync, readFileSync } from 'node:fs';

interface JsonTest {
  projectName?: string;
  status?: string;
}
interface JsonSpec {
  title?: string;
  file?: string;
  tests?: JsonTest[];
}
interface JsonSuite {
  suites?: JsonSuite[];
  specs?: JsonSpec[];
}

function collectFlaky(suite: JsonSuite, found: string[]): void {
  for (const spec of suite.specs ?? []) {
    for (const test of spec.tests ?? []) {
      if (test.status === 'flaky') {
        found.push(`${test.projectName ?? '?'} › ${spec.file ?? '?'} › ${spec.title ?? '?'}`);
      }
    }
  }
  for (const child of suite.suites ?? []) {
    collectFlaky(child, found);
  }
}

function emit(summary: string): void {
  const file = process.env.GITHUB_STEP_SUMMARY;
  if (file) {
    appendFileSync(file, summary);
  } else {
    process.stdout.write(summary);
  }
}

function main(reportPath: string | undefined): void {
  let parsed: JsonSuite;
  try {
    parsed = JSON.parse(readFileSync(reportPath ?? '', 'utf8')) as JsonSuite;
    if (!Array.isArray(parsed.suites)) {
      throw new Error('not a Playwright JSON report');
    }
  } catch {
    console.log(
      `::warning::Flaky report skipped: JSON report not found or unreadable (${reportPath})`,
    );
    emit('## Flaky tests\n\nJSON report missing or unreadable, so flaky tests were not counted.\n');
    return;
  }

  const flaky: string[] = [];
  collectFlaky(parsed, flaky);

  if (flaky.length === 0) {
    emit('## Flaky tests\n\nNo flaky tests: nothing passed only on retry.\n');
    return;
  }

  const noun = flaky.length === 1 ? 'flaky test' : 'flaky tests';
  console.log(`::warning::${flaky.length} ${noun} passed only on retry. See the job summary.`);
  emit(
    `## Flaky tests\n\n${flaky.length} flaky (passed only on retry):\n\n${flaky.map((t) => `- ${t}`).join('\n')}\n`,
  );
}

try {
  main(process.argv[2]);
} catch (error) {
  console.log(`::warning::Flaky report failed unexpectedly: ${String(error)}`);
}
process.exit(0);
