import { describe, expect, it } from 'vitest';
import { choiceFrom, resolveDark } from './theme';

describe('theme choice', () => {
    it('follows the system unless light or dark was chosen', () => {
        expect([choiceFrom(null), choiceFrom('sepia'), choiceFrom('dark')]).toEqual(['system', 'system', 'dark']);
        expect([resolveDark('system', true), resolveDark('light', true), resolveDark('dark', false)]).toEqual([
            true,
            false,
            true,
        ]);
    });
});
