import { LOCAL_DATA_KINDS, listLocalData } from './local-data';

/** Tools that write the visitor's work to localStorage as they go. Histories, accounts and settings are not drafts. */
const DRAFT_PATHS = new Set([
    '/tools/data-checker',
    '/tools/data-verifier',
    '/tools/html-viewer',
    '/tools/instant-visualizer',
    '/tools/invoice-generator',
    '/tools/markdown-editor',
    '/tools/running-text',
]);

function draftKeys(path: string): string[] {
    if (!DRAFT_PATHS.has(path) || !LOCAL_DATA_KINDS.some((kind) => kind.tool === path)) return [];
    try {
        return listLocalData(window.localStorage)
            .filter((entry) => entry.tool === path)
            .map((entry) => entry.key);
    } catch {
        // Storage is blocked, so the tool could not keep a draft either.
        return [];
    }
}

export const hasDrafts = (path: string) => draftKeys(path).length > 0;

/** Removes a tool's drafts and returns them, so they can be put back. */
export function takeDrafts(path: string): [string, string][] {
    return draftKeys(path).map((key) => {
        const value = window.localStorage.getItem(key) ?? '';
        window.localStorage.removeItem(key);
        return [key, value];
    });
}

export function restoreDrafts(drafts: [string, string][]) {
    drafts.forEach(([key, value]) => window.localStorage.setItem(key, value));
}
