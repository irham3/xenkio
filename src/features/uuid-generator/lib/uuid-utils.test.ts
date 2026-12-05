import { describe, expect, it } from 'vitest';
import { generateUUID, isValidUUID, NAMESPACES } from './uuid-utils';
import type { UUIDConfig, UUIDVersion } from '../types';

const config = (over: Partial<UUIDConfig>): UUIDConfig => ({
    version: 'v4',
    count: 1,
    uppercase: false,
    hyphens: true,
    ...over,
});

describe('generateUUID', () => {
    it('produces the RFC 4122 name-based vectors', () => {
        const name = 'www.example.com';
        expect(generateUUID(config({ version: 'v3', namespace: NAMESPACES.DNS, name }))).toEqual([
            '5df41881-3aed-3515-88a7-2f4a814cf09e',
        ]);
        expect(generateUUID(config({ version: 'v5', namespace: NAMESPACES.DNS, name }))).toEqual([
            '2ed6657d-e927-568b-95e1-2665a8aea6a2',
        ]);
    });

    it('sets version and variant bits and is unique', () => {
        for (const version of ['v1', 'v4', 'v6', 'v7'] as UUIDVersion[]) {
            const ids = generateUUID(config({ version, count: 50 }));
            expect(new Set(ids).size).toBe(50);
            for (const id of ids)
                expect(id).toMatch(
                    new RegExp(
                        `^[0-9a-f]{8}-[0-9a-f]{4}-${version.slice(1)}[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$`,
                    ),
                );
        }
    });

    it('applies format options and validates', () => {
        const [id] = generateUUID(config({ uppercase: true, hyphens: false }));
        expect(id).toMatch(/^[0-9A-F]{32}$/);
        expect(isValidUUID('not-a-uuid')).toBe(false);
    });

    it('keeps v7 ids ordered within a batch', () => {
        const ids = generateUUID(config({ version: 'v7', count: 50 }));
        expect([...ids].sort()).toEqual(ids);
    });
});
