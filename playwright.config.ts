import { defineConfig, devices } from '@playwright/test';
import type { FixtureOptions } from './src/fixtures';

const isCI = !!process.env.CI;

const baseURL = process.env.BASE_URL || 'http://localhost:4200';
const apiURL = process.env.API_URL || 'http://localhost:8080';
const smokeBaseURL = process.env.SMOKE_BASE_URL || 'https://demo.realworld.show';
const smokeApiURL = process.env.SMOKE_API_URL || 'https://api.realworld.show';

// The app's index.html loads icons and fonts from external hosts, and a slow answer holds back the
// page's load event. The browser resolves only the hosts under test; any other host fails at once.
// This is not done with `context.route`: while routing is on, Playwright answers CORS preflights
// itself, so the UI tests would no longer check the API's own CORS answers.
// Loopback is always allowed: the API address is baked into the frontend image and can be written
// differently from API_URL here. Chromium matches IPv6 addresses without their brackets.
const hostsUnderTest = [
  'localhost',
  '127.0.0.1',
  '::1',
  ...[baseURL, apiURL].map((url) => new URL(url).hostname.replace(/^\[|\]$/g, '')),
].map((host) => `EXCLUDE ${host}`);
const selfHostedBrowser = {
  ...devices['Desktop Chrome'],
  baseURL,
  stubIconFont: true,
  launchOptions: {
    args: [`--host-resolver-rules=${['MAP * ~NOTFOUND', ...hostsUnderTest].join(', ')}`],
  },
};

// Reporters are global in Playwright, not per project. The smoke job must pass
// `--reporter=list,github` so no HTML or JSON report is produced for the public demo (ADR 0002).
// Allure results are written only when ALLURE=1, which only the regression run sets.
const allureReporter: ['allure-playwright', { resultsDir: string }][] =
  process.env.ALLURE === '1' ? [['allure-playwright', { resultsDir: 'allure-results' }]] : [];

export default defineConfig<FixtureOptions>({
  retries: isCI ? 1 : 0,
  // Workers stay at 2: 4 workers are not faster (211 s and 213 s on average) and 1 is slower (docs/setup-and-maintenance.md, "CI values").
  workers: isCI ? 2 : undefined,
  // Whole-run cap in CI: about 9 times the slowest measured regression run (66 s) and below the 20 minute job timeouts.
  globalTimeout: isCI ? 10 * 60_000 : undefined,
  forbidOnly: isCI,
  reporter: isCI
    ? [
        ['list'],
        ['github'],
        ['html', { open: 'never' }],
        ['json', { outputFile: 'test-results/results.json' }],
        ...allureReporter,
      ]
    : [['list'], ['html', { open: 'never' }]],
  timeout: 30_000,
  expect: { timeout: 5_000 },
  use: {
    actionTimeout: 10_000,
    navigationTimeout: 15_000,
    trace: isCI ? 'on-first-retry' : 'retain-on-failure',
    screenshot: 'only-on-failure',
    video: isCI ? 'retain-on-failure' : 'off',
  },
  projects: [
    {
      name: 'ui',
      testDir: './tests/ui',
      fullyParallel: true,
      use: selfHostedBrowser,
      metadata: { apiURL },
    },
    {
      // No browser: API tests use the request fixture only.
      name: 'api',
      testDir: './tests/api',
      fullyParallel: true,
      use: { baseURL: apiURL },
      metadata: { apiURL },
    },
    {
      name: 'hybrid',
      testDir: './tests/hybrid',
      fullyParallel: true,
      use: selfHostedBrowser,
      metadata: { apiURL },
    },
    {
      // Opt-in, read-only checks against the public demo. Never records trace or video.
      name: 'smoke',
      testDir: './tests/smoke',
      timeout: 45_000,
      expect: { timeout: 10_000 },
      use: {
        ...devices['Desktop Chrome'],
        baseURL: smokeBaseURL,
        trace: 'off',
        video: 'off',
      },
      metadata: { apiURL: smokeApiURL },
    },
  ],
});
