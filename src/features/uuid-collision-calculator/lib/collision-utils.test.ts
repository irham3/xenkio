import { describe, it } from 'vitest';
import assert from 'node:assert/strict';
import {
    calcCollisionProbability,
    computeCollisionResult,
    formatProbability,
    formatScientific,
    parseIdCount,
    safeCountForProbability,
} from './collision-utils';

describe('uuid-collision-calculator', () => {
    it('behaves as specified', () => {
        const close = (actual: number, expected: number, tolerance = 1e-9) =>
            assert.ok(Math.abs(actual - expected) <= Math.abs(expected) * tolerance, `${actual} != ${expected}`);

        assert.equal(calcCollisionProbability(1, 122), 0);
        close(calcCollisionProbability(2, 8), 1 / 256);
        close(calcCollisionProbability(2, 122), 2 ** -122);
        assert.equal(calcCollisionProbability(257, 8), 1);
        close(calcCollisionProbability(1e6, 122), (1e6 * (1e6 - 1)) / 2 / 2 ** 122);
        // Exact and approximate branches agree where they meet.
        close(calcCollisionProbability(100_001, 40), calcCollisionProbability(100_000, 40), 1e-4);

        assert.equal(safeCountForProbability(0.5, 8), 20);
        assert.equal(safeCountForProbability(0.000001, 8), 2);
        close(safeCountForProbability(0.5, 122), 2.7149e18, 1e-4);

        assert.equal(formatProbability(1e-25), '1.00 × 10^-23%');
        assert.equal(formatProbability(0.5), '50.00%');
        assert.equal(formatProbability(0.9999999), '>99.99%');
        assert.equal(formatScientific(9.9999e36), '1.00 × 10^37');
        assert.equal(computeCollisionResult(1e100, 256).probabilityPct, '100%');

        assert.equal(parseIdCount('1,000,000'), 1e6);
        assert.equal(parseIdCount('1e12'), 1e12);
        for (const bad of ['', '0', '-5', '1.5', 'abc', '1e101', '0x10']) assert.equal(parseIdCount(bad), null, bad);
    });
});
