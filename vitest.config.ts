import { fileURLToPath } from 'node:url';
import { defineConfig } from 'vitest/config';

export default defineConfig({
    cacheDir: 'node_modules/.vite',
    resolve: { alias: { '@': fileURLToPath(new URL('./src', import.meta.url)) } },
    test: {
        include: ['src/**/*.test.ts', 'functions/**/*.test.ts', 'packages/**/*.test.ts'],
        environment: 'node',
        testTimeout: 10_000,
        // pdf-lib's ES build default-imports its CommonJS pako 1; left external, Node hands it the wrong export.
        server: { deps: { inline: ['pdf-lib'] } },
    },
});
