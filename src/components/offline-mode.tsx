'use client';

import { useEffect, useState, useSyncExternalStore } from 'react';
import { CloudArrowDown, WifiSlash } from '@phosphor-icons/react/dist/ssr';
import { ConfirmDownloadDialog } from '@/components/tools/confirm-download-dialog';
import { Button } from '@/components/ui/button';
import { downloads } from '@/lib/downloads';
import { formatDownloadSize } from '@/lib/downloads/format';
import { useDownloads } from '@/lib/downloads/use-downloads';
import { serviceWorkerEnabled } from '@/lib/service-worker';

const APP_ID = 'app';
const MODE_KEY = 'xenkio-offline-mode';
const DISMISSED_KEY = 'xenkio-offline-prompt-dismissed';

function subscribeOnline(listener: () => void) {
    window.addEventListener('online', listener);
    window.addEventListener('offline', listener);
    return () => {
        window.removeEventListener('online', listener);
        window.removeEventListener('offline', listener);
    };
}

const useOnline = () =>
    useSyncExternalStore(
        subscribeOnline,
        () => navigator.onLine,
        () => true,
    );

function read(key: string): boolean {
    try {
        return window.localStorage.getItem(key) === '1';
    } catch {
        return false;
    }
}

function write(key: string, on: boolean) {
    try {
        if (on) window.localStorage.setItem(key, '1');
        else window.localStorage.removeItem(key);
    } catch {
        // Storage is blocked: the choice lasts until the page is closed.
    }
}

/**
 * Work-offline mode. Asks once to save every tool page in this browser; after that, when a newer
 * version of Xenkio is online, it fetches only the files that changed. Offline, it says so.
 */
export function OfflineMode() {
    const online = useOnline();
    const { items } = useDownloads([APP_ID]);
    const app = items[APP_ID];
    // Nothing renders before the download state is read, so reading storage here cannot mismatch the server.
    const [enabled, setEnabled] = useState(() => typeof window !== 'undefined' && read(MODE_KEY));
    const [dismissed, setDismissed] = useState(() => typeof window === 'undefined' || read(DISMISSED_KEY));
    const [asking, setAsking] = useState(false);
    const supported = typeof window !== 'undefined' && serviceWorkerEnabled();

    // The person opted in earlier: a new version of the app brings new files, so fetch them while online.
    useEffect(() => {
        if (!supported || !enabled || !online || app?.status !== 'missing') return;
        void downloads.download(APP_ID);
    }, [supported, enabled, online, app?.status]);

    if (!online) {
        return (
            <div
                role="status"
                className="fixed inset-x-0 bottom-0 z-40 flex items-center justify-center gap-2 bg-ink px-4 py-2 text-sm text-white"
            >
                <WifiSlash className="size-4 shrink-0" weight="bold" aria-hidden="true" />
                {app?.status === 'saved'
                    ? 'You are offline. Every saved tool still works.'
                    : 'You are offline. Tools you opened before may still work.'}
            </div>
        );
    }

    if (!supported || !app || dismissed || enabled || app.status === 'unavailable') return null;

    const enable = () => {
        write(MODE_KEY, true);
        setEnabled(true);
        void downloads.download(APP_ID);
    };
    const dismiss = () => {
        write(DISMISSED_KEY, true);
        setDismissed(true);
    };

    return (
        <>
            <div
                role="region"
                aria-label="Work offline"
                className="fixed bottom-4 left-4 right-4 z-40 flex flex-col gap-3 rounded-[10px] border border-gray-200 bg-white p-4 shadow-lg sm:left-auto sm:max-w-sm"
            >
                <p className="flex items-center gap-2 font-medium text-ink">
                    <CloudArrowDown className="size-5 shrink-0" weight="bold" aria-hidden="true" />
                    Work offline
                </p>
                <p className="text-sm text-gray-600">
                    Save every tool in this browser and Xenkio opens with no internet. It only checks for updates when
                    you are online.
                </p>
                <div className="flex gap-2">
                    <Button type="button" size="sm" onClick={() => setAsking(true)}>
                        Save for offline
                    </Button>
                    <Button type="button" size="sm" variant="ghost" onClick={dismiss}>
                        Not now
                    </Button>
                </div>
            </div>
            <ConfirmDownloadDialog
                open={asking}
                onOpenChange={setAsking}
                name="all tool pages"
                bytes={app.size}
                confirmLabel="Save"
                description={`This saves every tool page, ${formatDownloadSize(app.size)} in total, in this browser. Later it only downloads what changed in a new version of Xenkio.`}
                onConfirm={enable}
            />
        </>
    );
}
