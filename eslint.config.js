// https://docs.expo.dev/guides/using-eslint/
const { defineConfig } = require('eslint/config');
const expoConfig = require('eslint-config-expo/flat');

module.exports = defineConfig([
  expoConfig,
  {
    ignores: ['dist/*', 'android/*', 'ios/*'],
  },
  {
    // The test runners copy the module under test next to the test as .mjs
    // before running it, so these imports only resolve at run time.
    files: ['scripts/*-tests/**/*.test.mjs'],
    rules: { 'import/no-unresolved': 'off' },
  },
]);
