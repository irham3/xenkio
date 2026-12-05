import { describe, it } from 'vitest';
import assert from 'node:assert/strict';
import { describeCron, nextExecutions, parseCron } from './cron-parser';

describe('crontab-generator', () => {
    it('behaves as specified', () => {
        const from = new Date(Date.UTC(2026, 0, 1, 0, 0));
        const runs = (expression: string, count = 4) =>
            nextExecutions(expression, count, from, true).map((date) => date.toISOString().slice(0, 16));
        const days = (expression: string) => runs(expression).map((run) => Number(run.slice(8, 10)));

        assert.deepEqual(days('0 0 */2 * *'), [3, 5, 7, 9]);
        // 13th of the month OR a Friday.
        assert.deepEqual(days('0 0 13 * fri'), [2, 9, 13, 16]);
        assert.deepEqual(days('0 0 * * 7'), [4, 11, 18, 25]);
        assert.deepEqual(runs('5/20 9-10 * JAN *', 4), [
            '2026-01-01T09:05',
            '2026-01-01T09:25',
            '2026-01-01T09:45',
            '2026-01-01T10:05',
        ]);
        assert.deepEqual(runs('0 0 29 2 *', 2), ['2028-02-29T00:00', '2032-02-29T00:00']);
        assert.deepEqual(runs('@daily', 1), ['2026-01-02T00:00']);
        assert.deepEqual(runs('0 0 31 2 *'), []);

        for (const bad of [
            '* * * *',
            '60 * * * *',
            '5abc * * * *',
            '1-5-7 * * * *',
            '*/0 * * * *',
            '5-2 * * * *',
            ', * * * *',
        ]) {
            assert.equal(parseCron(bad), null, bad);
        }
        assert.equal(describeCron('0 9 * * 1-5'), 'At 9:00 AM, on Monday through Friday');
        assert.equal(describeCron('*/5 * * * *'), 'Every 5 minutes');
        assert.equal(describeCron('30 */6 1,15 * *'), 'At minute 30, every 6 hours, on day 1 and 15 of the month');
    });
});
