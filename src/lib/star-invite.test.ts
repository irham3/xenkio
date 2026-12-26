import { expect, it } from 'vitest';
import { claimStarInvite } from './star-invite';

it('invites once per browser, and never when it cannot remember', () => {
    const kept = new Map<string, string>();
    const storage = {
        length: 0,
        clear: () => kept.clear(),
        key: () => null,
        getItem: (key: string) => kept.get(key) ?? null,
        setItem: (key: string, value: string) => void kept.set(key, value),
        removeItem: (key: string) => void kept.delete(key),
    };
    expect([claimStarInvite(() => storage), claimStarInvite(() => storage)]).toEqual([true, false]);

    const blocked = () => {
        throw new Error('storage is blocked');
    };
    expect(claimStarInvite(blocked)).toBe(false);
});
