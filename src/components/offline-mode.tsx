'use client';

import { useEffect, useState, useSyncExternalStore } from 'react';
import { CloudArrowDown, WifiSlash } from '@phosphor-icons/react/dist/ssr';
import { ConfirmDownloadDialog } from '@/components/tools/confirm-download-dialog';
import { Button } from '@/components/ui/button';
import { downloads } from '@/lib/downloads';
import { formatDownloadSize } from '@/lib/downloads/format';
import { useDownloads } from '@/lib/downloads/use-downloads';
import { connectionIsMetered, offlineOptedOut, setOfflineOptOut } from '@/lib/offline-mode';
import { serviceWorkerEnabled } from '@/lib/service-worker';

const APP_ID = 'app';
const START_DELAY_MS = 3000;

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

/**
 * Work-offline mode. On a connection that is not metered, every tool page is saved in the background a few
 * seconds after the first visit, and later only the files a new version changed. On a metered connection it
 * asks first. Turning it off (Not now, or removing the pages in My desk) keeps it off.
 */
export function OfflineMode() {
    const online = useOnline();
    const { items } = useDownloads([APP_ID]);
    const app = items[APP_ID];
    const [optedOut, setOptedOut] = useState(() => typeof window === 'undefined' || offlineOptedOut());
    const [asking, setAsking] = useState(false);
    const supported = typeof window !== 'undefined' && serviceWorkerEnabled();
    const metered = typeof window !== 'undefined' && connectionIsMetered();
    const missing = app?.status === 'missing';
    const automatic = supported && online && missing && !optedOut && !metered;

    useEffect(() => {
        if (!automatic) return;
        const timer = window.setTimeout(() => void downloads.download(APP_ID), START_DELAY_MS);
        return () => window.clearTimeout(timer);
    }, [automatic]);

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

    if (!supported || !missing || optedOut || !metered) return null;

    const decline = () => {
        setOfflineOptOut(true);
        setOptedOut(true);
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
                    You are on a metered connection, so nothing was saved yet. Save every tool in this browser and
                    Xenkio opens with no internet.
                </p>
                <div className="flex gap-2">
                    <Button type="button" size="sm" onClick={() => setAsking(true)}>
                        Save for offline
                    </Button>
                    <Button type="button" size="sm" variant="ghost" onClick={decline}>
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
                onConfirm={() => void downloads.download(APP_ID)}
            />
        </>
    );
}
