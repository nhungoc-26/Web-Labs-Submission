import js from '@eslint/js';
import tseslint from 'typescript-eslint';
import reactHooks from 'eslint-plugin-react-hooks';
import jsxA11y from 'eslint-plugin-jsx-a11y';
import globals from 'globals';

export default tseslint.config(
  { ignores: ['**/dist/**', '**/node_modules/**', '**/test/fixtures/**', '**/playwright-report/**'] },
  js.configs.recommended,
  ...tseslint.configs.recommended,
  {
    files: ['**/*.{ts,tsx}'],
    languageOptions: { globals: { ...globals.browser, ...globals.node } },
    rules: {
      // Exercise 0.2: no debugging console.log in shipped code (stderr logging is allowed).
      'no-console': ['error', { allow: ['error', 'warn'] }],
      '@typescript-eslint/no-explicit-any': 'error',
      '@typescript-eslint/no-unused-vars': ['error', { argsIgnorePattern: '^_', varsIgnorePattern: '^_' }],
    },
  },
  {
    files: ['**/*.tsx'],
    plugins: { 'react-hooks': reactHooks, 'jsx-a11y': jsxA11y },
    rules: {
      ...reactHooks.configs.recommended.rules,
      ...jsxA11y.configs.strict.rules,
      // Exercise 0.1: <center> and other obsolete HTML are forbidden.
      'no-restricted-syntax': [
        'error',
        { selector: "JSXOpeningElement[name.name='center']", message: 'Obsolete HTML4 <center>: use CSS.' },
        { selector: "JSXOpeningElement[name.name='div'] > JSXAttribute[name.name='onClick']", message: 'Clickable <div>: use <button>.' },
      ],
    },
  },
);
