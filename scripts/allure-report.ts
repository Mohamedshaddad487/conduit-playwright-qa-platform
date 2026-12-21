// Generates the Allure report from a results folder; never fails the job.
// Usage: node scripts/allure-report.ts <results-dir> <report-dir>
// On any failure it prints a `::warning::` line and writes a placeholder page at <report-dir>/index.html
// so the deploy can still publish the Playwright HTML report. Always exits 0.
// ALLURE_FORCE_FAILURE=1 forces the failure path; it exists only for this script and its test.
import { spawnSync } from 'node:child_process';
import { mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

const PLACEHOLDER = `<!doctype html>
<html lang="en">
  <head>
    <meta charset="utf-8" />
    <title>Allure report unavailable</title>
  </head>
  <body>
    <h1>Allure report generation failed</h1>
    <p>The Playwright HTML report for this run is still available.</p>
  </body>
</html>
`;

function generate(resultsDir: string, reportDir: string): void {
  if (process.env.ALLURE_FORCE_FAILURE === '1') {
    throw new Error('forced by ALLURE_FORCE_FAILURE');
  }
  const cli = join(import.meta.dirname, '..', 'node_modules', 'allure', 'cli.js');
  const result = spawnSync(process.execPath, [cli, 'generate', resultsDir, '-o', reportDir], {
    encoding: 'utf8',
  });
  if (result.status !== 0) {
    throw new Error(result.stderr || result.stdout || `allure exited with ${result.status}`);
  }
}

function main(resultsDir: string | undefined, reportDir: string | undefined): void {
  if (!resultsDir || !reportDir) {
    console.log('::warning::Allure report skipped: usage is allure-report.ts <results> <report>');
    return;
  }
  try {
    generate(resultsDir, reportDir);
  } catch (error) {
    const reason = (error instanceof Error ? error.message : String(error)).split('\n')[0];
    console.log(`::warning::Allure report generation failed, publishing a placeholder: ${reason}`);
    try {
      mkdirSync(reportDir, { recursive: true });
      writeFileSync(join(reportDir, 'index.html'), PLACEHOLDER);
    } catch {
      console.log('::warning::Allure placeholder page could not be written');
    }
  }
}

main(process.argv[2], process.argv[3]);
