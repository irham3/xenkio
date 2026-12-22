'use client';

import Link from 'next/link';
import { useEffect, useMemo, useRef, useState, useSyncExternalStore } from 'react';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import {
    exportLocalData,
    importLocalData,
    listLocalData,
    parseLocalDataImport,
    removeLocalData,
    type LocalDataEntry,
} from '@/lib/local-data';
import { removeLegacyOcrData } from '@/lib/downloads/legacy';

const OFFLINE_PACK_KEY = 'xenkio-offline-pack';
const CHANGE_EVENT = 'local-storage';

function subscribe(onChange: () => void) {
    window.addEventListener('storage', onChange);
    window.addEventListener(CHANGE_EVENT, onChange);
    return () => {
        window.removeEventListener('storage', onChange);
        window.removeEventListener(CHANGE_EVENT, onChange);
    };
}

function snapshot(): string {
    try {
        return JSON.stringify(listLocalData(window.localStorage));
    } catch {
        return '[]';
    }
}

const notifyChange = () => window.dispatchEvent(new Event(CHANGE_EVENT));

function formatBytes(bytes: number): string {
    if (bytes < 1024) return `${bytes} B`;
    if (bytes < 1024 ** 2) return `${(bytes / 1024).toFixed(1)} KB`;
    if (bytes < 1024 ** 3) return `${(bytes / 1024 ** 2).toFixed(1)} MB`;
    return `${(bytes / 1024 ** 3).toFixed(2)} GB`;
}

interface BrowserStorage {
    usage: number | null;
    quota: number | null;
}

async function readBrowserStorage(): Promise<BrowserStorage> {
    const estimate = await navigator.storage?.estimate?.().catch(() => undefined);
    return { usage: estimate?.usage ?? null, quota: estimate?.quota ?? null };
}

/** Everything on disk besides localStorage: caches, leftover OCR data and unfinished export files. */
async function removeStoredFiles(): Promise<void> {
    if (typeof caches !== 'undefined') await Promise.all((await caches.keys()).map((name) => caches.delete(name)));
    await removeLegacyOcrData();
    try {
        await (await navigator.storage.getDirectory()).removeEntry('scratch', { recursive: true });
    } catch {
        // Nothing there, or another tab is writing to it.
    }
}

function downloadText(text: string, name: string) {
    const url = URL.createObjectURL(new Blob([text], { type: 'application/json' }));
    const a = document.createElement('a');
    a.href = url;
    a.download = name;
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 30_000);
}

export function LocalDataManager() {
    const raw = useSyncExternalStore(subscribe, snapshot, () => '[]');
    const entries = useMemo<LocalDataEntry[]>(() => JSON.parse(raw), [raw]);
    const [includeSecrets, setIncludeSecrets] = useState(false);
    const [storage, setStorage] = useState<BrowserStorage | null>(null);
    const [storageTick, setStorageTick] = useState(0);
    const importRef = useRef<HTMLInputElement>(null);

    useEffect(() => {
        let active = true;
        void readBrowserStorage().then((info) => {
            if (active) setStorage(info);
        });
        return () => {
            active = false;
        };
    }, [storageTick]);

    const total = entries.reduce((sum, entry) => sum + entry.bytes, 0);
    const portable = entries.filter((entry) => entry.known && entry.portable);
    const hasSecrets = portable.some((entry) => entry.sensitive);

    const handleExport = () => {
        const text = exportLocalData(window.localStorage, { includeSensitive: includeSecrets });
        downloadText(text, `xenkio-data-${new Date().toISOString().slice(0, 10)}.json`);
    };

    const handleImport = async (file: File) => {
        const parsed = parseLocalDataImport(await file.text());
        if (!parsed.ok) {
            toast.error(parsed.reason);
            return;
        }
        const keys = Object.keys(parsed.entries);
        const overwriting = keys.filter((key) => window.localStorage.getItem(key) !== null).length;
        if (overwriting > 0 && !window.confirm(`This replaces ${overwriting} item(s) you already have. Continue?`))
            return;
        const { saved, failed } = importLocalData(window.localStorage, parsed.entries);
        notifyChange();
        if (failed.length > 0) toast.error(`Restored ${saved}, but ${failed.length} did not fit in browser storage.`);
        else toast.success(`Restored ${saved} item(s). Reload any open tool to see them.`);
    };

    const handleRemove = (entry: LocalDataEntry) => {
        removeLocalData(window.localStorage, [entry.key]);
        notifyChange();
    };

    const handleRemoveAll = async () => {
        if (
            !window.confirm(
                'Delete everything Xenkio keeps in this browser, including offline files? This cannot be undone.',
            )
        )
            return;
        window.localStorage.clear();
        await removeStoredFiles();
        notifyChange();
        setStorageTick((n) => n + 1);
        toast.success('All local data deleted.');
    };

    const handleRemoveOffline = async () => {
        if (!window.confirm('Remove every offline file, model and engine? They have to be downloaded again.')) return;
        await removeStoredFiles();
        window.localStorage.removeItem(OFFLINE_PACK_KEY);
        notifyChange();
        setStorageTick((n) => n + 1);
        toast.success('Offline files removed.');
    };

    return (
        <div className="flex flex-col gap-10">
            <section className="flex flex-col gap-4" aria-labelledby="saved-heading">
                <div className="flex flex-wrap items-end justify-between gap-3">
                    <div>
                        <h2 id="saved-heading" className="text-2xl font-semibold tracking-tight text-ink">
                            Saved in this browser
                        </h2>
                        <p className="mt-1 text-gray-600">
                            {entries.length === 0
                                ? 'Nothing saved yet'
                                : `${entries.length} ${entries.length === 1 ? 'item' : 'items'}, about ${formatBytes(total)}`}
                        </p>
                    </div>
                    <div className="flex flex-wrap gap-2">
                        <Button variant="outline" onClick={handleExport} disabled={portable.length === 0}>
                            Export
                        </Button>
                        <Button variant="outline" onClick={() => importRef.current?.click()}>
                            Import
                        </Button>
                        <input
                            ref={importRef}
                            type="file"
                            accept="application/json,.json"
                            className="sr-only"
                            aria-label="Import a Xenkio data file"
                            onChange={(event) => {
                                const file = event.target.files?.[0];
                                event.target.value = '';
                                if (file) void handleImport(file);
                            }}
                        />
                    </div>
                </div>

                {hasSecrets && (
                    <label className="flex items-start gap-2 text-gray-700">
                        <input
                            type="checkbox"
                            className="mt-1"
                            checked={includeSecrets}
                            onChange={(event) => setIncludeSecrets(event.target.checked)}
                        />
                        <span>
                            Include authenticator secrets in the export. Anyone with the file can generate your codes,
                            so keep it somewhere private.
                        </span>
                    </label>
                )}

                {entries.length > 0 && (
                    <ul className="divide-y divide-dashed divide-gray-300 border-y border-dashed border-gray-300">
                        {entries.map((entry) => (
                            <li key={entry.key} className="flex items-center justify-between gap-3 py-2.5">
                                <div className="min-w-0">
                                    <p className="truncate font-medium text-ink">
                                        {entry.tool ? (
                                            <Link href={entry.tool} className="hover:underline">
                                                {entry.label}
                                            </Link>
                                        ) : (
                                            entry.label
                                        )}
                                    </p>
                                    <p className="text-[0.9375rem] text-gray-600">
                                        {formatBytes(entry.bytes)}
                                        {entry.sensitive && ', holds secrets'}
                                        {!entry.known && ', not recognised, never exported'}
                                    </p>
                                </div>
                                <Button
                                    variant="ghost"

                                    onClick={() => handleRemove(entry)}
                                    aria-label={`Delete ${entry.label}`}
                                >
                                    Delete
                                </Button>
                            </li>
                        ))}
                    </ul>
                )}
            </section>

            <section className="flex flex-col gap-3" aria-labelledby="offline-heading">
                <h2 id="offline-heading" className="text-2xl font-semibold tracking-tight text-ink">
                    Offline files and models
                </h2>
                <p className="text-gray-600">
                    {storage === null
                        ? 'Checking browser storage.'
                        : storage.usage !== null && storage.quota !== null
                          ? `${formatBytes(storage.usage)} used of about ${formatBytes(storage.quota)} the browser allows for this site.`
                          : ''}{' '}
                    Removing them frees space. Models and engines come back only when you press Download again.{' '}
                    <Link href="/my-desk" className="font-semibold text-brand underline underline-offset-4">
                        Remove one model at a time on My desk
                    </Link>
                </p>
                <div>
                    <Button variant="outline" onClick={() => void handleRemoveOffline()}>
                        Remove offline files
                    </Button>
                </div>
            </section>

            <section
                className="-mx-5 -mb-5 flex flex-col gap-3 bg-washi-deep p-5 sm:-mx-8 sm:-mb-8 sm:p-8 md:-mx-10 md:-mb-10 md:px-10"
                aria-labelledby="wipe-heading"
            >
                <h2 id="wipe-heading" className="text-2xl font-semibold tracking-tight text-ink">
                    Start clean
                </h2>
                <p className="text-gray-600">
                    Deletes everything above in one go. Export first if you want to keep anything.
                </p>
                <div>
                    <Button variant="destructive" onClick={() => void handleRemoveAll()}>
                        Delete all local data
                    </Button>
                </div>
            </section>
        </div>
    );
}
