import { describe, expect, it } from 'vitest';
import { cleanUrl } from './links';

describe('cleanUrl', () => {
    it('adds https, turns an email into mailto and refuses other schemes', () => {
        expect(cleanUrl('example.com/a')).toBe('https://example.com/a');
        expect(cleanUrl('me@example.com')).toBe('mailto:me@example.com');
        expect(cleanUrl('javascript:alert(1)')).toBeNull();
        expect(cleanUrl('file:///etc/passwd')).toBeNull();
        expect(cleanUrl('  ')).toBeNull();
    });
});
