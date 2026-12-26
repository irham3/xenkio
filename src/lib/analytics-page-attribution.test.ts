import { afterEach, describe, expect, it, vi } from 'vitest';
import { contextOf } from './analytics-page-context';

const { events, posthog } = vi.hoisted(() => {
    const properties: Record<string, unknown> = {};
    const events: { event: string; properties: Record<string, unknown> }[] = [];
    return {
        events,
        posthog: {
            init: () => undefined,
            register: (context: Record<string, unknown>) => Object.assign(properties, context),
            unregister: (key: string) => delete properties[key],
            capture: (event: string, own?: Record<string, unknown>) => {
                events.push({ event, properties: { ...properties, ...own } });
            },
        },
    };
});
vi.mock('posthog-js', () => ({ default: posthog }));
vi.mock('posthog-js/dist/lazy-recorder', () => ({}));
vi.mock('posthog-js/dist/web-vitals-with-attribution', () => ({}));
vi.mock('posthog-js/dist/dead-clicks-autocapture', () => ({}));
vi.mock('posthog-js/dist/exception-autocapture', () => ({}));
vi.mock('./analytics-props', () => ({ environmentProps: () => ({}) }));

afterEach(() => {
    vi.unstubAllEnvs();
    vi.unstubAllGlobals();
});

describe('analytics attribution across navigation', () => {
    it('keeps the current route on events and removes tool properties on content routes', async () => {
        vi.stubEnv('NODE_ENV', 'production');
        vi.stubEnv('NEXT_PUBLIC_POSTHOG_KEY', 'local-test-key');
        vi.stubGlobal('navigator', {});
        const { setContext, track } = await import('./analytics');

        setContext(contextOf('/tools/compress-pdf-to-200kb'));
        track('$pageview');
        track('tool_used');
        track('file_downloaded', { extension: 'pdf' });

        setContext(contextOf('/tools/pdf-compressor'));
        track('$pageview');
        track('file_downloaded', { extension: 'pdf' });

        setContext(contextOf('/about'));
        track('$pageview');

        await vi.waitFor(() => expect(events).toHaveLength(6));
        expect(events.map(({ event, properties }) => [event, properties.tool, properties.tool_entry])).toEqual([
            ['$pageview', 'pdf-compressor', 'compress-pdf-to-200kb'],
            ['tool_used', 'pdf-compressor', 'compress-pdf-to-200kb'],
            ['file_downloaded', 'pdf-compressor', 'compress-pdf-to-200kb'],
            ['$pageview', 'pdf-compressor', 'pdf-compressor'],
            ['file_downloaded', 'pdf-compressor', 'pdf-compressor'],
            ['$pageview', undefined, undefined],
        ]);
        expect(events[5].properties).toEqual({ page_type: 'content' });
    });
});
