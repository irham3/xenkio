import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { CREDIT_GROUPS } from './credits';

const entries = CREDIT_GROUPS.flatMap((group) => group.entries);

describe('credits', () => {
    it('names every shipped dependency', () => {
        const { dependencies } = JSON.parse(readFileSync('package.json', 'utf8')) as {
            dependencies: Record<string, string>;
        };
        const names = new Set(entries.map((entry) => entry.name));
        expect(Object.keys(dependencies).filter((name) => !names.has(name))).toEqual([]);
    });

    it('matches THIRD_PARTY_NOTICES.md', () => {
        const notices = readFileSync('THIRD_PARTY_NOTICES.md', 'utf8');
        const missing = entries.filter((entry) => !notices.includes(`[${entry.name}]`));
        expect(missing.map((entry) => entry.name)).toEqual([]);
    });
});
