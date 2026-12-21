import eslint from '@eslint/js';
import playwright from 'eslint-plugin-playwright';
import tseslint from 'typescript-eslint';

export default tseslint.config(
  { ignores: ['test-results/', 'playwright-report/', 'allure-results/', 'allure-report/'] },
  eslint.configs.recommended,
  tseslint.configs.recommended,
  {
    files: ['tests/**/*.ts', 'src/**/*.ts'],
    plugins: { playwright },
  },
  {
    files: ['tests/**/*.ts'],
    rules: playwright.configs['flat/recommended'].rules,
  },
  {
    // No fixed sleeps, no network-idle waits, no forced actions, in tests and support code.
    files: ['tests/**/*.ts', 'src/**/*.ts'],
    rules: {
      'playwright/no-wait-for-timeout': 'error',
      'playwright/no-networkidle': 'error',
      'playwright/no-force-option': 'error',
    },
  },
);
