const { defineConfig } = require('@playwright/test');
module.exports = defineConfig({
  testDir: './tests/accessibility',
  testMatch: '*.spec.cjs',
  timeout: 90000,
  globalTimeout: 600000,
  workers: 1,
  forbidOnly: Boolean(process.env.CI),
  retries: process.env.CI ? 1 : 0,
  reporter: [
    ['list'],
    ['json', { outputFile: 'reports/accessibility.json' }],
    ['html', { outputFolder: 'reports/accessibility-html', open: 'never' }],
  ],
  outputDir: 'reports/accessibility-results',
  use: { baseURL: 'http://127.0.0.1:4175', trace: 'retain-on-failure' },
  projects: [
    { name: 'chromium', use: { browserName: 'chromium' } },
    { name: 'webkit', use: { browserName: 'webkit' } },
  ],
  webServer: {
    command: 'python3 scripts/a11y_server.py',
    url: 'http://127.0.0.1:4175/__qa/index.html',
    reuseExistingServer: false,
    timeout: 30000,
  },
});
