import type { BeforeSendFn, PostHog, Properties } from 'posthog-js';

const KEY = process.env.NEXT_PUBLIC_POSTHOG_KEY;
const HOST = process.env.NEXT_PUBLIC_POSTHOG_HOST || 'https://us.i.posthog.com';

// Off without a key and in `next dev`, so local work never pollutes the data.
const enabled = Boolean(KEY) && process.env.NODE_ENV === 'production';

/** The browser's opt-out signal. Do Not Track is left to PostHog's `respect_dnt`. */
const optedOut = () => 'globalPrivacyControl' in navigator && navigator.globalPrivacyControl === true;

let client: Promise<PostHog> | undefined;

/** Share links such as the running-text tool carry user text in the query or hash, so only the path may leave. */
function stripUrl(value: unknown): unknown {
    if (typeof value !== 'string' || !/^https?:\/\//.test(value)) return value;
    try {
        const url = new URL(value);
        return url.origin + url.pathname;
    } catch {
        return value;
    }
}

function stripUrls(props?: Properties): Properties | undefined {
    return props && Object.fromEntries(Object.entries(props).map(([key, value]) => [key, stripUrl(value)]));
}

/** A tab title can hold what the visitor typed, such as a timer label, so it is dropped. */
export const sanitizeEvent: BeforeSendFn = (event) => {
    if (!event) return event;
    const properties = stripUrls(event.properties) ?? {};
    delete properties.title;
    return { ...event, properties, $set: stripUrls(event.$set), $set_once: stripUrls(event.$set_once) };
};

/** Loads PostHog on first use, so visitors without analytics never download it. */
function load(): Promise<PostHog> | undefined {
    if (!enabled || !KEY || optedOut()) return undefined;
    client ??= import('posthog-js').then(({ default: posthog }) => {
        posthog.init(KEY, {
            api_host: HOST,
            before_send: sanitizeEvent,
            // Memory only: no cookie, no localStorage, so no consent banner is needed.
            persistence: 'memory',
            person_profiles: 'identified_only',
            respect_dnt: true,
            // Pageviews are sent by <Analytics /> because the export is a client-routed app.
            capture_pageview: false,
            capture_pageleave: true,
            // Page content can hold user input and file names, so nothing is scraped from it.
            autocapture: false,
            // Error messages and click targets can quote file names.
            capture_exceptions: false,
            capture_dead_clicks: false,
            capture_heatmaps: false,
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
