import { describe, expect, it } from 'vitest';
import { sanitizeEvent } from './analytics';

describe('analytics', () => {
    it('drops the tab title and URL queries before an event leaves', () => {
        const sent = sanitizeEvent({
            uuid: '1',
            event: '$pageview',
            properties: { title: 'Call Sam - Timer', $current_url: 'https://xenkio.com/tools/timer?label=Sam#x' },
        });
        expect(sent?.properties).toEqual({ $current_url: 'https://xenkio.com/tools/timer' });
    });
});

describe('analytics replay and errors', () => {
    it('strips the replay URL and keeps only the error type', () => {
        const sent = sanitizeEvent({
            uuid: '2',
            event: '$exception',
            properties: {
                $snapshot_data: [
                    { type: 4, data: { href: 'https://xenkio.com/tools/timer?label=Sam' } },
                    { type: 5, data: { tag: '$pageview', payload: { href: 'https://xenkio.com/tools/timer#Sam' } } },
                ],
                $exception_list: [{ type: 'TypeError', value: 'cannot read secret.pdf' }],
            },
        });
        expect(sent?.properties.$snapshot_data).toEqual([
            { type: 4, data: { href: 'https://xenkio.com/tools/timer' } },
            { type: 5, data: { tag: '$pageview', payload: { href: 'https://xenkio.com/tools/timer' } } },
        ]);
        expect(sent?.properties.$exception_list).toEqual([{ type: 'TypeError', value: 'TypeError' }]);
    });
});
