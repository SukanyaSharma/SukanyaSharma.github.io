module.exports = [
  {
    files: [
      'scripts/archive.js',
      'tests/accessibility/checks.js',
      'tests/accessibility/harness.js',
    ],
    languageOptions: {
      ecmaVersion: 'latest',
      sourceType: 'script',
      globals: { document: 'readonly', window: 'readonly', fetch: 'readonly', URL: 'readonly' },
    },
    rules: {
      'no-undef': 'error',
      'no-unused-vars': 'error',
      'no-unreachable': 'error',
      'no-constant-condition': 'error',
      eqeqeq: 'error',
    },
  },
];
