import { fileURLToPath } from 'node:url';
import { defineConfig } from 'vitest/config';

export default defineConfig({
    cacheDir: 'node_modules/.vite',
    resolve: { alias: { '@': fileURLToPath(new URL('./src', import.meta.url)) } },
    test: {
        include: ['src/**/*.test.ts', 'functions/**/*.test.ts'],
        environment: 'node',
        testTimeout: 10_000,
        // pdf-lib's ES build reads pako 1 (CommonJS) through `import * as`, which plain Node cannot do.
        server: { deps: { inline: ['pdf-lib'] } },
    },
});
