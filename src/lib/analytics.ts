import type { PostHog } from 'posthog-js';

const KEY = process.env.NEXT_PUBLIC_POSTHOG_KEY;
const HOST = process.env.NEXT_PUBLIC_POSTHOG_HOST || 'https://us.i.posthog.com';

// Off without a key and in `next dev`, so local work never pollutes the data.
const enabled = Boolean(KEY) && process.env.NODE_ENV === 'production';

let client: Promise<PostHog> | undefined;

/** Loads PostHog on first use, so visitors without analytics never download it. */
function load(): Promise<PostHog> | undefined {
    if (!enabled || !KEY) return undefined;
    client ??= import('posthog-js').then(({ default: posthog }) => {
        posthog.init(KEY, {
            api_host: HOST,
            // Memory only: no cookie, no localStorage, so no consent banner is needed.
            persistence: 'memory',
            person_profiles: 'identified_only',
            respect_dnt: true,
            // Pageviews are sent by <Analytics /> because the export is a client-routed app.
            capture_pageview: false,
            capture_pageleave: true,
            // Page content can hold user input and file names, so nothing is scraped from it.
            autocapture: false,
            disable_session_recording: true,
            disable_surveys: true,
            advanced_disable_flags: true,
            // Extra scripts would be blocked by cross-origin isolation on the video compressor.
            disable_external_dependency_loading: true,
        });
        return posthog;
    });
    return client;
}

export type EventProps = Record<string, string | number | boolean>;

/** Sends one event. Callers pass only tool slugs and counts, never user input or file data. */
export function track(event: string, props?: EventProps): void {
    void load()?.then((posthog) => posthog.capture(event, props));
}
