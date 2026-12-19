import js from '@eslint/js'
import style from '@stylistic/eslint-plugin'
import globals from 'globals'

export default [
  { ignores: ['docs/**', 'libs/**'] },
  js.configs.recommended,
  {
    files: ['**/*.js'],
    plugins: { style },
    rules: {
      'no-var': 'error',
      'prefer-const': 'error',
      'style/indent': ['error', 2, { SwitchCase: 1 }],
      'style/quotes': ['error', 'single', { avoidEscape: true }],
      'style/semi': ['error', 'never'],
      'style/comma-dangle': ['error', 'always-multiline'],
    },
  },
  {
    files: ['src/**/*.js', 'test/browser/*.js'],
    languageOptions: { globals: globals.browser },
  },
  {
    files: ['src/image-resize/worker.js', 'test/browser/measure.js'],
    languageOptions: { globals: globals.worker },
  },
  {
    files: ['test/**/*.js', 'vite.config/*.js'],
    languageOptions: { globals: globals.node },
  },
  {
    files: ['test/browser/resize.js'],
    languageOptions: { globals: { resizeImage: 'readonly' } },
  },
]
