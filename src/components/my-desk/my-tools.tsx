'use client';

import { useSyncExternalStore } from 'react';
import { RecentTools } from '@/components/my-desk/recent-tools';
import { Sheet } from '@/components/shared/sheet';
import { SavedSlips } from '@/components/my-desk/saved-slips';

const noSubscription = () => () => undefined;

/** Waits for the browser's stored lists, so a full desk never flashes as an empty one. */
export function MyTools() {
    const ready = useSyncExternalStore(
        noSubscription,
        () => true,
        () => false,
    );
    if (!ready) return <p className="mt-28 min-h-48 text-gray-600">Reading your desk…</p>;
    return (
        <>
            <Sheet>
                <SavedSlips />
            </Sheet>
            <RecentTools />
        </>
    );
}
