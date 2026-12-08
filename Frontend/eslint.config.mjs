import { defineConfig, globalIgnores } from 'eslint/config';
import nextVitals from 'eslint-config-next/core-web-vitals';
import nextTs from 'eslint-config-next/typescript';

const eslintConfig = defineConfig([
  ...nextVitals,
  ...nextTs,
  globalIgnores([
    '.next/**',
    'out/**',
    'build/**',
    'node_modules/**',
    'public/sw.js',
    'public/sw.js.map',
    'public/swe-worker-*.js',
    'next-env.d.ts',
    'jest.config.ts',
  ]),
  {
    rules: {
      '@typescript-eslint/no-explicit-any': 'error',
    },
  },
]);

export default eslintConfig;
