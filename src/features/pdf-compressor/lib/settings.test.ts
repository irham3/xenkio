import { describe, expect, it } from 'vitest';
import { DEFAULT_SETTINGS } from '../constants';
import { isCustom, resolveProfile } from './settings';

describe('resolveProfile', () => {
    it('maps each preset to its documented numbers', () => {
        const at = (level: 'low' | 'medium' | 'high') => resolveProfile({ ...DEFAULT_SETTINGS, level });
        expect(at('low')).toEqual({ quality: 0.82, maxImageSide: 3000, renderScale: 2 });
        expect(at('medium')).toEqual({ quality: 0.65, maxImageSide: 2000, renderScale: 1.5 });
        expect(at('high')).toEqual({ quality: 0.45, maxImageSide: 1400, renderScale: 1 });
    });

    it('lets hand-set values win and treats 0 as the original size', () => {
        const custom = { ...DEFAULT_SETTINGS, quality: 0.9, maxImageSide: 0 };
        expect(resolveProfile(custom)).toMatchObject({ quality: 0.9, maxImageSide: Infinity });
        expect(isCustom(custom)).toBe(true);
        expect(isCustom(DEFAULT_SETTINGS)).toBe(false);
    });
});
