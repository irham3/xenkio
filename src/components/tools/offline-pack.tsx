'use client';

import { useState, useSyncExternalStore } from 'react';
import { CheckCircle, CircleNotch, Minus, WarningCircle } from '@phosphor-icons/react/dist/ssr';
import { Button } from '@/components/ui/button';
import { PACK_ITEMS } from '@/lib/offline-pack';
import { serviceWorkerEnabled } from '@/lib/service-worker';

type ItemState = 'idle' | 'running' | 'done' | 'skipped' | 'failed';

const STORAGE_KEY = 'xenkio-offline-pack';

const noSubscription = () => () => undefined;

/** Ids saved on an earlier visit, read after hydration so the server page matches. */
function parseSaved(raw: string): Record<string, ItemState> {
    try {
        const ids: unknown = JSON.parse(raw);
        return Array.isArray(ids) ? Object.fromEntries(ids.map((id) => [String(id), 'done' as const])) : {};
    } catch {
        return {};
    }
}

function StateIcon({ state }: { state: ItemState }) {
    if (state === 'running')
        return <CircleNotch className="size-5 animate-spin text-gray-600" weight="bold" aria-hidden="true" />;
    if (state === 'done') return <CheckCircle className="size-5 text-primary-600" weight="fill" aria-hidden="true" />;
    if (state === 'failed')
        return <WarningCircle className="size-5 text-destructive" weight="fill" aria-hidden="true" />;
    return <Minus weight="bold" className="size-5 text-gray-400" aria-hidden="true" />;
}

const STATE_LABEL: Record<ItemState, string> = {
    idle: 'Not saved',
    running: 'Downloading',
    done: 'Saved',
    skipped: 'Skipped on this device',
    failed: 'Failed, try again',
};

/** Downloads every model and engine up front, so all tools keep working with no connection. */
export function OfflinePack() {
    const [session, setSession] = useState<Record<string, ItemState>>({});
    const [running, setRunning] = useState(false);
    const supported = useSyncExternalStore(noSubscription, serviceWorkerEnabled, () => true);
    const savedRaw = useSyncExternalStore(
        noSubscription,
        () => localStorage.getItem(STORAGE_KEY) ?? '[]',
        () => '[]',
    );
    const states = { ...parseSaved(savedRaw), ...session };

    const saved = PACK_ITEMS.filter((item) => states[item.id] === 'done').length;
    const finished = PACK_ITEMS.every((item) => states[item.id] === 'done' || states[item.id] === 'skipped');

    const start = async () => {
        setRunning(true);
        // Asks the browser not to clear the saved files when it is short on space.
        void navigator.storage?.persist?.();
        for (const item of PACK_ITEMS) {
            if (states[item.id] === 'done') continue;
            setSession((current) => ({ ...current, [item.id]: 'running' }));
            let result: ItemState = 'done';
            try {
                await item.run();
            } catch (error) {
                console.error(`Offline pack: ${item.id}`, error);
                result = item.optional ? 'skipped' : 'failed';
            }
            setSession((current) => {
                const next = { ...states, ...current, [item.id]: result };
                const done = PACK_ITEMS.filter((entry) => next[entry.id] === 'done').map((entry) => entry.id);
                localStorage.setItem(STORAGE_KEY, JSON.stringify(done));
                return next;
            });
        }
        setRunning(false);
    };

    return (
        <section aria-labelledby="offline-pack-title" className="panel flex flex-col gap-5 p-5 sm:p-6">
            <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                <div className="max-w-xl">
                    <h2 id="offline-pack-title" className="text-lg font-semibold text-ink">
                        Use every tool offline
                    </h2>
                    <p className="mt-1 text-sm text-gray-600">
                        Some tools download a model or engine the first time you open them. Save them all now, about 600
                        MB, and the tools keep working with the connection off. Nothing is uploaded; files only come
                        down to this browser.
                    </p>
                </div>
                <Button onClick={start} disabled={running || !supported || finished} className="shrink-0">
                    {running
                        ? `Saving ${saved} of ${PACK_ITEMS.length}…`
                        : finished
                          ? 'All saved'
                          : 'Save for offline use'}
                </Button>
            </div>

            {!supported && (
                <p className="text-sm text-gray-600">
                    Offline saving works on the live site (https), not in a development build.
                </p>
            )}

            <ul className="grid gap-x-8 gap-y-3 sm:grid-cols-2">
                {PACK_ITEMS.map((item) => {
                    const state = states[item.id] ?? 'idle';
                    return (
                        <li key={item.id} className="flex items-start gap-3">
                            <span className="mt-0.5 shrink-0">
                                <StateIcon state={state} />
                            </span>
                            <span className="min-w-0 text-sm">
                                <span className="block font-medium text-ink">{item.label}</span>
                                <span className="block text-gray-600">
                                    {item.tools} · {STATE_LABEL[state]}
                                </span>
                            </span>
                        </li>
                    );
                })}
            </ul>

            <p role="status" className="text-sm text-gray-600">
                {finished
                    ? 'Saved. Tools that need the internet by nature, like the speed test and video downloader, still do.'
                    : ''}
            </p>
        </section>
    );
}
