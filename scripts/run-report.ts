// Summarises a Playwright JSON report for the two non-blocking repeat runs.
// Usage: node scripts/run-report.ts <stress|quarantine> <report.json>
// Writes a markdown summary to $GITHUB_STEP_SUMMARY (stdout when unset) and workflow commands to stdout.
//
// stress: lists every test that failed at least once across the repeats (a quarantine candidate).
//   Exits 1 when the report is missing or unreadable, has global errors, or ran zero tests, so a
//   filter that selects nothing never looks green. Candidates alone exit 0.
// quarantine: always exits 0 and always warns. Zero quarantined tests is the normal state.
import { appendFileSync, readFileSync } from 'node:fs';

interface JsonTest {
  projectName?: string;
  status?: string;
}
interface JsonSpec {
  title?: string;
  file?: string;
  line?: number;
  tests?: JsonTest[];
}
interface JsonSuite {
  suites?: JsonSuite[];
  specs?: JsonSpec[];
  errors?: unknown[];
}

interface Row {
  name: string;
  runs: number;
  failed: number;
}

// With --repeat-each, every repeat is its own entry in `tests`, so one entry is one run.
// Skipped runs are not counted. `flaky` (passed on retry) counts as failed at least once.
function collect(suite: JsonSuite, rows: Map<string, Row>): void {
  for (const spec of suite.specs ?? []) {
    for (const test of spec.tests ?? []) {
      if (test.status === 'skipped') continue;
      // The line keeps two tests with the same title under different describe blocks apart.
      const where =
        spec.line === undefined ? (spec.file ?? '?') : `${spec.file ?? '?'}:${spec.line}`;
      const name = `${test.projectName ?? '?'} › ${where} › ${spec.title ?? '?'}`;
      const row = rows.get(name) ?? { name, runs: 0, failed: 0 };
      row.runs += 1;
      if (test.status === 'unexpected' || test.status === 'flaky') row.failed += 1;
      rows.set(name, row);
    }
  }
  for (const child of suite.suites ?? []) {
    collect(child, rows);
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

function cell(text: string): string {
  return text.replaceAll('|', '\\|');
}

function table(rows: Row[]): string {
  const lines = ['| Test | Failed | Runs |', '| --- | ---: | ---: |'];
  for (const row of rows) {
    lines.push(`| ${cell(row.name)} | ${row.failed} | ${row.runs} |`);
  }
  return `${lines.join('\n')}\n`;
}

function load(reportPath: string | undefined): { rows: Row[]; errors: number } | undefined {
  try {
    const parsed = JSON.parse(readFileSync(reportPath ?? '', 'utf8')) as JsonSuite;
    if (!Array.isArray(parsed.suites)) return undefined;
    const rows = new Map<string, Row>();
    collect(parsed, rows);
    return { rows: [...rows.values()], errors: parsed.errors?.length ?? 0 };
  } catch {
    return undefined;
  }
}

function stress(reportPath: string | undefined): number {
  const report = load(reportPath);
  if (!report) {
    console.log(`::error title=Stress run::JSON report not found or unreadable (${reportPath}).`);
    emit('## Stress run\n\nFAILED: the JSON report is missing or unreadable.\n');
    return 1;
  }
  if (report.errors > 0) {
    console.log(`::error title=Stress run::The report has ${report.errors} global error(s).`);
    emit(`## Stress run\n\nFAILED: the report has ${report.errors} global error(s).\n`);
    return 1;
  }
  if (report.rows.length === 0) {
    console.log(
      '::error title=Stress run::The report contains zero tests: the filter selected nothing.',
    );
    emit(
      '## Stress run\n\nFAILED: the report contains zero tests, so the filter selected nothing.\n',
    );
    return 1;
  }

  const runs = report.rows.reduce((sum, row) => sum + row.runs, 0);
  const candidates = report.rows
    .filter((row) => row.failed > 0)
    .sort((a, b) => b.failed - a.failed);
  const header = `## Stress run\n\n${report.rows.length} tests, ${runs} runs (the \`repeat_each\` repeats).\n\n`;
  if (candidates.length === 0) {
    console.log('::notice title=Stress run::No test failed in any repeat.');
    emit(`${header}No quarantine candidates: no test failed in any repeat.\n`);
    return 0;
  }
  const noun = candidates.length === 1 ? 'candidate' : 'candidates';
  console.log(
    `::warning title=Stress run::${candidates.length} quarantine ${noun} failed at least once. See the job summary.`,
  );
  emit(
    `${header}${candidates.length} quarantine ${noun} (failed at least once). A test that is a candidate in 2 stress runs within 28 days gets \`@quarantine\`.\n\n${table(candidates)}`,
  );
  return 0;
}

function quarantine(reportPath: string | undefined): number {
  const title = 'Quarantine (non-blocking)';
  const report = load(reportPath);
  if (!report) {
    console.log(`::warning title=${title}::JSON report not found or unreadable (${reportPath}).`);
    emit(
      '## Quarantine run\n\nThe JSON report is missing or unreadable, so the outcome is unknown.\n',
    );
    return 0;
  }
  if (report.errors > 0) {
    console.log(
      `::warning title=${title}::The run had ${report.errors} global error(s), so the outcome is unknown.`,
    );
    emit(
      `## Quarantine run\n\nThe run had ${report.errors} global error(s) (for example a spec that fails to load), so the outcome is unknown.\n`,
    );
    return 0;
  }
  if (report.rows.length === 0) {
    console.log(`::warning title=${title}::No quarantined tests.`);
    emit('## Quarantine run\n\nNo quarantined tests (no test carries `@quarantine`).\n');
    return 0;
  }
  const failing = report.rows.filter((row) => row.failed > 0);
  const status = failing.length === 0 ? 'all passed' : `${failing.length} still failing`;
  console.log(
    `::warning title=${title}::${report.rows.length} quarantined tests ran: ${status}. They never block.`,
  );
  emit(
    `## Quarantine run\n\n${report.rows.length} quarantined tests ran: ${status}.\n\n${table(report.rows)}`,
  );
  return 0;
}

let code: number;
try {
  const [mode, reportPath] = process.argv.slice(2);
  if (mode === 'stress') {
    code = stress(reportPath);
  } else if (mode === 'quarantine') {
    code = quarantine(reportPath);
  } else {
    console.log('::error::Usage: run-report.ts <stress|quarantine> <report.json>');
    code = 2;
  }
} catch (error) {
  // An unexpected failure must not look like a pass for stress, and must not block for quarantine.
  const mode = process.argv[2];
  console.log(
    `::${mode === 'stress' ? 'error' : 'warning'}::Run report failed unexpectedly: ${String(error)}`,
  );
  code = mode === 'stress' ? 1 : 0;
}
process.exit(code);
