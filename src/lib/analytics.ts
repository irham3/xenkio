import type { BeforeSendFn, PostHog, Properties } from 'posthog-js';

const KEY = process.env.NEXT_PUBLIC_POSTHOG_KEY;
const HOST = process.env.NEXT_PUBLIC_POSTHOG_HOST || 'https://us.i.posthog.com';

// Off without a key and in `next dev`, so local work never pollutes the data.
const enabled = Boolean(KEY) && process.env.NODE_ENV === 'production';

/** The browser's opt-out signal. Do Not Track is left to PostHog's `respect_dnt`. */
const optedOut = () => 'globalPrivacyControl' in navigator && navigator.globalPrivacyControl === true;

/** Where text, previews and file names come from the visitor: the tool workspace and dialogs over it. */
const PRIVATE_AREAS = ['.tool-body', '[role="dialog"]'];

/** rrweb's meta and custom events, which carry the page URL of a replay. */
const RRWEB_META = 4;
const RRWEB_CUSTOM = 5;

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

function isRecord(value: unknown): value is Record<string, unknown> {
    return typeof value === 'object' && value !== null && !Array.isArray(value);
}

/** Web vitals nest URLs and heatmaps key their data by URL, so keys and nested values are stripped too. */
function stripDeep(value: unknown): unknown {
    if (Array.isArray(value)) return value.map(stripDeep);
    if (!isRecord(value)) return stripUrl(value);
    return Object.fromEntries(Object.entries(value).map(([key, item]) => [String(stripUrl(key)), stripDeep(item)]));
}

function stripUrls(props?: Properties): Properties | undefined {
    return props && (stripDeep(props) as Properties);
}

/** A replay is too large to walk, and only its meta and custom events hold page URLs. */
function stripSnapshots(data: unknown): unknown {
    if (!Array.isArray(data)) return data;
    return data.map((item) => {
        if (!isRecord(item) || !isRecord(item.data)) return item;
        if (item.type === RRWEB_META) return { ...item, data: { ...item.data, href: stripUrl(item.data.href) } };
        if (item.type === RRWEB_CUSTOM) return { ...item, data: stripDeep(item.data) };
        return item;
    });
}

/** Error messages can quote file names or typed text, so only the error type and stack are kept. */
function redactExceptions(list: unknown): unknown {
    return Array.isArray(list) ? list.map((item) => (isRecord(item) ? { ...item, value: item.type } : item)) : list;
}

/** A tab title can hold what the visitor typed, such as a timer label, so it is dropped. */
export const sanitizeEvent: BeforeSendFn = (event) => {
    if (!event) return event;
    const { $snapshot_data: snapshots, $exception_list: exceptions, ...rest } = event.properties ?? {};
    const properties: Properties = stripUrls(rest) ?? {};
    delete properties.title;
    delete properties.$exception_message;
    if (snapshots !== undefined) properties.$snapshot_data = stripSnapshots(snapshots);
    if (exceptions !== undefined) properties.$exception_list = stripUrls({ list: redactExceptions(exceptions) })?.list;
    return { ...event, properties, $set: stripUrls(event.$set), $set_once: stripUrls(event.$set_once) };
};

/**
 * The replay, web vitals, dead click and error extensions are bundled instead of fetched from
 * PostHog's CDN: cross-origin isolation on the video compressor would block a third-party script.
 */
function loadExtensions(): Promise<unknown> {
    return Promise.all([
        import('posthog-js/dist/lazy-recorder'),
        import('posthog-js/dist/web-vitals'),
        import('posthog-js/dist/dead-clicks-autocapture'),
        import('posthog-js/dist/exception-autocapture'),
    ]);
}

/** Loads PostHog on first use, so visitors without analytics never download it. */
function load(): Promise<PostHog> | undefined {
    if (!enabled || !KEY || optedOut()) return undefined;
    client ??= Promise.all([import('posthog-js'), loadExtensions()]).then(([{ default: posthog }]) => {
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
            // Clicks, rage clicks and dead clicks are recorded by element, never by the text on it.
            autocapture: true,
            mask_all_text: true,
            mask_all_element_attributes: true,
            capture_dead_clicks: true,
            capture_heatmaps: true,
            capture_exceptions: true,
            capture_performance: { web_vitals: true, network_timing: false },
            session_recording: {
                maskAllInputs: true,
                // The visitor's text and media are masked and blanked, while the layout stays. The tab
                // title is masked because it can hold a timer label.
                maskTextSelector: ['title', ...PRIVATE_AREAS.flatMap((area) => [area, `${area} *`])].join(', '),
                blockSelector: PRIVATE_AREAS.flatMap((area) =>
                    ['img', 'video', 'canvas', 'audio', 'iframe'].map((tag) => `${area} ${tag}`),
                ).join(', '),
                recordHeaders: false,
                recordBody: false,
            },
            disable_surveys: true,
            // Remote config stays on: it is what switches replay and heatmaps on. Flags are not used.
            advanced_disable_feature_flags: true,
            // Everything needed is bundled above; extra scripts would break cross-origin isolation.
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

/** Tags every later event (clicks, errors, replays) with the tool in view, or clears the tag. */
export function setContext(props: EventProps | undefined): void {
    void load()?.then((posthog) => {
        if (props) posthog.register(props);
        else ['tool', 'category'].forEach((key) => posthog.unregister(key));
    });
}
