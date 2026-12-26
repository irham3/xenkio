// What Xenkio keeps in this browser, and how to move or remove it. Everything here reads and writes the
// page's own localStorage; nothing is sent anywhere.
import { FAVORITES_KEY, RECENT_KEY, REMEMBER_KEY } from './saved-tools';
import { STAR_INVITE_KEY } from './star-invite';

export interface LocalDataKind {
    label: string;
    tool?: string;
    /** Exact key, or a prefix ending in `*`. */
    keys: string[];
    /** Holds secrets; left out of exports unless the user opts in. */
    sensitive?: boolean;
    /** False when the value only makes sense with files the browser holds, so a copy elsewhere is useless. */
    portable?: boolean;
}

export const LOCAL_DATA_KINDS: LocalDataKind[] = [
    { label: 'Timer', tool: '/tools/timer', keys: ['xenkio-timer-v1'] },
    { label: 'Pomodoro timer', tool: '/tools/pomodoro-timer', keys: ['xenkio-pomodoro*'] },
    { label: 'Teleprompter', tool: '/tools/teleprompter', keys: ['xenkio-teleprompter-config'] },
    { label: 'Running text', tool: '/tools/running-text', keys: ['xenkio-running-text-v1'] },
    { label: 'Event timekeeper', tool: '/tools/event-timekeeper', keys: ['xenkio-event-timekeeper-v1'] },
    { label: 'Data checker', tool: '/tools/data-checker', keys: ['xenkio-data-checker-state'] },
    { label: 'Data verifier', tool: '/tools/data-verifier', keys: ['xenkio_data_verifier*'] },
    {
        label: 'Instant visualizer',
        tool: '/tools/instant-visualizer',
        keys: ['xenkio_instant_visualizer*', 'visualizer-raw-data', 'visualizer-charts', 'visualizer-analysis'],
    },
    { label: 'Invoice draft', tool: '/tools/invoice-generator', keys: ['xenkio:invoice-draft'] },
    { label: 'Link shortener history', tool: '/tools/link-shortener', keys: ['link-shortener-history'] },
    { label: 'Markdown editor draft', tool: '/tools/markdown-editor', keys: ['xenkio:markdown-editor'] },
    { label: 'HTML viewer', tool: '/tools/html-viewer', keys: ['html-viewer-state'] },
    { label: 'UUID history', tool: '/tools/uuid-generator', keys: ['xenkio-uuid-history'] },
    {
        label: 'Authenticator accounts',
        tool: '/tools/totp-authenticator',
        keys: ['totp-authenticator-accounts'],
        sensitive: true,
    },
    { label: 'Speech to text model choice', tool: '/tools/speech-to-text', keys: ['xenkio-stt-model'] },
    { label: 'Meeting notes settings', tool: '/tools/meeting-notes', keys: ['xenkio-meeting-settings'] },
    { label: 'Document to Markdown setting', tool: '/tools/doc-to-md', keys: ['docToMdStrategy'] },
    { label: 'PDF reader gesture guide', tool: '/tools/pdf-reader', keys: ['xenkio-gesture-guide-seen'] },
    {
        label: 'Saved and recent tools',
        tool: '/my-desk',
        keys: [FAVORITES_KEY, RECENT_KEY, REMEMBER_KEY],
    },
    { label: 'Old offline pack status', keys: ['xenkio-offline-pack'], portable: false },
    { label: 'Theme', keys: ['theme'] },
    { label: 'GitHub star invitation shown', keys: [STAR_INVITE_KEY] },
    { label: 'Usage analytics identifiers', keys: ['ph_*', '__ph_*'], portable: false },
];

export interface LocalDataEntry {
    key: string;
    label: string;
    tool?: string;
    bytes: number;
    sensitive: boolean;
    portable: boolean;
    /** False for keys Xenkio does not recognise. They are listed so nothing is hidden, but never imported. */
    known: boolean;
}

const matches = (pattern: string, key: string) =>
    pattern.endsWith('*') ? key.startsWith(pattern.slice(0, -1)) : pattern === key;

function kindOf(key: string): LocalDataKind | undefined {
    return LOCAL_DATA_KINDS.find((kind) => kind.keys.some((pattern) => matches(pattern, key)));
}

/** UTF-16 storage: two bytes per character, key included. */
const sizeOf = (key: string, value: string) => (key.length + value.length) * 2;

export function listLocalData(storage: Storage): LocalDataEntry[] {
    const entries: LocalDataEntry[] = [];
    for (let i = 0; i < storage.length; i++) {
        const key = storage.key(i);
        const value = key === null ? null : storage.getItem(key);
        if (key === null || value === null) continue;
        const kind = kindOf(key);
        entries.push({
            key,
            label: kind?.label ?? key,
            tool: kind?.tool,
            bytes: sizeOf(key, value),
            sensitive: kind?.sensitive ?? false,
            portable: kind ? kind.portable !== false : false,
            known: kind !== undefined,
        });
    }
    return entries.sort((a, b) => Number(b.known) - Number(a.known) || a.label.localeCompare(b.label));
}

const EXPORT_APP = 'xenkio-local-data';
const EXPORT_VERSION = 1;

export interface ExportOptions {
    includeSensitive: boolean;
}

export function exportLocalData(storage: Storage, { includeSensitive }: ExportOptions): string {
    const entries: Record<string, string> = {};
    for (const entry of listLocalData(storage)) {
        if (!entry.known || !entry.portable) continue;
        if (entry.sensitive && !includeSensitive) continue;
        const value = storage.getItem(entry.key);
        if (value !== null) entries[entry.key] = value;
    }
    return JSON.stringify({ app: EXPORT_APP, version: EXPORT_VERSION, exportedAt: new Date().toISOString(), entries });
}

export type ParsedImport = { ok: true; entries: Record<string, string> } | { ok: false; reason: string };

/** Accepts only the shape exportLocalData writes, and only keys that belong to a known tool. */
export function parseLocalDataImport(text: string): ParsedImport {
    let data: unknown;
    try {
        data = JSON.parse(text);
    } catch {
        return { ok: false, reason: 'This is not a Xenkio data file.' };
    }
    if (typeof data !== 'object' || data === null) return { ok: false, reason: 'This is not a Xenkio data file.' };
    const { app, version, entries } = data as Record<string, unknown>;
    if (app !== EXPORT_APP) return { ok: false, reason: 'This is not a Xenkio data file.' };
    if (version !== EXPORT_VERSION) return { ok: false, reason: 'This file comes from a different version of Xenkio.' };
    if (typeof entries !== 'object' || entries === null) return { ok: false, reason: 'This file has no data in it.' };

    const accepted: Record<string, string> = {};
    for (const [key, value] of Object.entries(entries)) {
        const kind = kindOf(key);
        if (typeof value === 'string' && kind && kind.portable !== false) accepted[key] = value;
    }
    if (Object.keys(accepted).length === 0) return { ok: false, reason: 'Nothing in this file can be restored.' };
    return { ok: true, entries: accepted };
}

/** Writes what fits and returns the keys the browser refused (storage full). */
export function importLocalData(
    storage: Storage,
    entries: Record<string, string>,
): { saved: number; failed: string[] } {
    let saved = 0;
    const failed: string[] = [];
    for (const [key, value] of Object.entries(entries)) {
        try {
            storage.setItem(key, value);
            saved++;
        } catch {
            failed.push(key);
        }
    }
    return { saved, failed };
}

export function removeLocalData(storage: Storage, keys: string[]): void {
    for (const key of keys) storage.removeItem(key);
}
