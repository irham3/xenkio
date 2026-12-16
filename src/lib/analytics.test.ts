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
