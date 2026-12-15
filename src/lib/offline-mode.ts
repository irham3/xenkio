/** The choice behind work-offline mode: on by default, and it stays off once the person says no. */
const OPT_OUT_KEY = 'xenkio-offline-opt-out';

export function offlineOptedOut(): boolean {
    try {
        return window.localStorage.getItem(OPT_OUT_KEY) === '1';
    } catch {
        return false;
    }
}

export function setOfflineOptOut(optOut: boolean): void {
    try {
        if (optOut) window.localStorage.setItem(OPT_OUT_KEY, '1');
        else window.localStorage.removeItem(OPT_OUT_KEY);
    } catch {
        // Storage is blocked: the choice lasts until the page is closed.
    }
}

interface NetworkInformation {
    saveData?: boolean;
    type?: string;
}

/** Saving 57 MB unasked is fine on Wi-Fi, not on a metered or data-saving connection. */
export function connectionIsMetered(): boolean {
    const connection = (navigator as Navigator & { connection?: NetworkInformation }).connection;
    return Boolean(connection?.saveData) || connection?.type === 'cellular';
}
