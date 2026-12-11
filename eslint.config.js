import js from '@eslint/js';
import eslintReact from '@eslint-react/eslint-plugin';
import reactHooks from 'eslint-plugin-react-hooks';
import reactRefresh from 'eslint-plugin-react-refresh';
import globals from 'globals';
import tseslint from 'typescript-eslint';

export default tseslint.config(
  { ignores: ['dist'] },
  {
    files: ['**/*.{ts,tsx}'],
    extends: [
      js.configs.recommended,
      ...tseslint.configs.recommended,
      eslintReact.configs['recommended-typescript'],
      reactHooks.configs.flat.recommended,
    ],
    languageOptions: { ecmaVersion: 'latest', globals: globals.browser },
    plugins: { 'react-refresh': reactRefresh },
    rules: {
      'react-refresh/only-export-components': ['warn', { allowConstantExport: true }],
      // React Compiler rule: it flags mutating three.js objects in useFrame, which is how R3F is
      // meant to be used. This project doesn't use the compiler.
      'react-hooks/immutability': 'off',
      // Naming only (mesh -> meshRef); the existing names read fine.
      '@eslint-react/naming-convention-ref-name': 'off',
    },
  },
);
