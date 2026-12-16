import { afterEach, describe, expect, it, vi } from 'vitest';
import { createFlash } from './use-flash';

afterEach(() => vi.useRealTimers());

describe('createFlash', () => {
    it('restarts the wait on a new value and drops the reset on cancel', () => {
        vi.useFakeTimers();
        const set = vi.fn();
        const flash = createFlash<string>(set, 2000);

        flash.show('a');
        vi.advanceTimersByTime(1500);
        flash.show('b');
        vi.advanceTimersByTime(1500);
        expect(set.mock.calls).toEqual([['a'], ['b']]);
        vi.advanceTimersByTime(500);
        expect(set).toHaveBeenLastCalledWith(null);

        set.mockClear();
        flash.show('c');
        flash.cancel();
        vi.advanceTimersByTime(5000);
        expect(set.mock.calls).toEqual([['c']]);
    });
});
