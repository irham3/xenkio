import type { BeforeSendFn, PostHog, Properties } from 'posthog-js';
import { environmentProps } from './analytics-props';

const KEY = process.env.NEXT_PUBLIC_POSTHOG_KEY;
const HOST = process.env.NEXT_PUBLIC_POSTHOG_HOST || 'https://us.i.posthog.com';

// Off without a key and in `next dev`, so local work never pollutes the data.
const enabled = Boolean(KEY) && process.env.NODE_ENV === 'production';

/** The browser's opt-out signal. Do Not Track is left to PostHog's `respect_dnt`. */
const optedOut = () => 'globalPrivacyControl' in navigator && navigator.globalPrivacyControl === true;

/** Where text, previews and file names come from the visitor: the tool workspace and dialogs over it. */
const PRIVATE_AREAS = ['.tool-body', '[role="dialog"]'];

/** Local builds and preview deployments, which PostHog's test-account filter then leaves out. */
const TEST_HOSTS = /^(localhost|127\.0\.0\.1|\[::1\]|.+\.pages\.dev)$/;

/** Their answer to a click is drawn or native, so no page change follows and they would all look dead. */
const SILENT_CLICKS = [
    '.ph-no-deadclick',
    '.ph-no-capture',
    'a[download]',
    'canvas',
    'video',
    'audio',
    'input',
    'select',
    'textarea',
];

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
        // INP and LCP are measured with their cause by default, which only this build of the file can do.
        import('posthog-js/dist/web-vitals-with-attribution'),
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
            // Ad click ids identify a person, so only the utm_* campaign names are kept.
            mask_personal_data_properties: true,
            internal_or_test_user_hostname: TEST_HOSTS,
            // Pageviews are sent by <Analytics /> because the export is a client-routed app.
            capture_pageview: false,
            capture_pageleave: true,
            // Clicks, rage clicks and dead clicks are recorded by element, never by the text on it.
            autocapture: true,
            mask_all_text: true,
            mask_all_element_attributes: true,
            // Steppers, page arrows and text selection are clicked fast on purpose.
            rageclick: {
                content_ignorelist: ['next', 'previous', 'prev', '<', '>', '←', '→', '+', '-', '−', '–'],
                ignore_text_selection: true,
            },
            capture_dead_clicks: { css_selector_ignorelist: SILENT_CLICKS },
            capture_heatmaps: true,
            capture_exceptions: {
                capture_unhandled_errors: true,
                capture_unhandled_rejections: true,
                capture_console_errors: false,
            },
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
        posthog.register(environmentProps());
        return posthog;
    });
    return client;
}

export type EventProps = Record<string, string | number | boolean>;

/** Sends one event. Callers pass only slugs, counts, ranges and fixed words, never user input or file data. */
export function track(event: string, props?: EventProps): void {
    void load()?.then((posthog) => posthog.capture(event, props));
}

const CONTEXT_KEYS = ['page_type', 'tool', 'tool_entry', 'category', 'uses_network'] as const;

/** The page in view. `tool` and what follows are set on tool pages only. */
export interface PageContext {
    page_type: string;
    tool?: string;
    tool_entry?: string;
    category?: string;
    uses_network?: boolean;
}

/** Tags every later event (clicks, errors, replays) with the page and tool in view. */
export function setContext(context: PageContext): void {
    void load()?.then((posthog) => {
        CONTEXT_KEYS.filter((key) => context[key] === undefined).forEach((key) => posthog.unregister(key));
        posthog.register(context);
    });
}
