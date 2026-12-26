import { defineConfig, globalIgnores } from 'eslint/config';
import nextVitals from 'eslint-config-next/core-web-vitals';
import nextTs from 'eslint-config-next/typescript';

const eslintConfig = defineConfig([
    ...nextVitals,
    ...nextTs,
    // Override default ignores of eslint-config-next.
    // E2E flows are plain default-exported async functions run by scripts/qa/e2e.mjs.
    { files: ['scripts/qa/e2e/*.mjs'], rules: { 'import/no-anonymous-default-export': 'off' } },
    globalIgnores([
        // Default ignores of eslint-config-next:
        '.next/**',
        'out/**',
        'build/**',
        'next-env.d.ts',
        'public/**',
        'packages/*/dist/**',
        '.open-next/**',
        // Hidden folders hold local tooling and extra checkouts
        '.*/**',
        '**/.venv/**',
    ]),
]);

export default eslintConfig;
