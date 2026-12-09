import { fileURLToPath } from 'node:url';
import { defineConfig } from 'vitest/config';

export default defineConfig({
    cacheDir: 'node_modules/.vite',
    resolve: { alias: { '@': fileURLToPath(new URL('./src', import.meta.url)) } },
    test: {
        include: ['src/**/*.test.ts', 'functions/**/*.test.ts'],
        environment: 'node',
        testTimeout: 10_000,
        // pdf-lib's ES build star-imports pako 1, which is CommonJS; Vite's transform gives it the right shape.
        server: { deps: { inline: ['pdf-lib'] } },
    },
});
