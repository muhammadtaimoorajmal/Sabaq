import { defineConfig } from '@playwright/test';
import base from './playwright.config';

/** Captures the README screenshots (`npm run screenshots`), with the same servers as the tests. */
export default defineConfig({
  ...base,
  testDir: './screenshots',
  outputDir: '../test-results/screenshots',
  timeout: 120_000,
  fullyParallel: true,
  retries: 0,
  reporter: 'list',
  projects: [{ name: 'screenshots', use: { ...base.projects?.[0]?.use } }],
});
