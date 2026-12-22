'use client';

import { useEffect, useState } from 'react';
import { DownloadSimple, Trash } from '@phosphor-icons/react/dist/ssr';
import { Fold } from '@/components/shared/fold';
import { DownloadRows } from '@/components/tools/download-rows';
import { HttpsNotice } from '@/components/tools/https-notice';
import { DOWNLOADS_SECTION_ID } from '@/components/tools/models-context';
import { Button } from '@/components/ui/button';
import { downloads } from '@/lib/downloads';
import { DOWNLOAD_GROUPS, DOWNLOADS } from '@/lib/downloads/catalog';
import { formatDownloadSize } from '@/lib/downloads/format';
import { useDownloads } from '@/lib/downloads/use-downloads';

const ALL_IDS = DOWNLOADS.map((item) => item.id);
// The pages themselves are not a model or engine, so "Remove all" leaves them.
const REMOVABLE_IDS = DOWNLOADS.filter((item) => item.group !== 'The app').map((item) => item.id);

/** Every model and engine on one page, with the space they take. */
export function DownloadManager() {
    const { items, used } = useDownloads(ALL_IDS);
    const [running, setRunning] = useState(false);
    const [others, setOthers] = useState({ count: 0, bytes: 0 });
    const [free, setFree] = useState<number | null>(null);
    const missing = ALL_IDS.filter((id) => items[id]?.status === 'missing');
    const saved = REMOVABLE_IDS.some((id) => items[id]?.removable);

    useEffect(() => {
        let active = true;
        void downloads.unlisted().then((files) => {
            if (!active) return;
            setOthers({ count: files.length, bytes: files.reduce((total, file) => total + file.bytes, 0) });
        });
        // The browser's own estimate; some browsers have none, and then nothing is shown.
        void navigator.storage?.estimate?.().then(({ quota, usage }) => {
            if (active && quota !== undefined) setFree(Math.max(0, quota - (usage ?? 0)));
        });
        return () => {
            active = false;
        };
    }, [items]);

    const downloadAll = async () => {
        const size = missing.reduce((total, id) => total + (items[id]?.size ?? 0), 0);
        if (!window.confirm(`Download ${missing.length} items, up to ${formatDownloadSize(size)}?`)) return;
        setRunning(true);
        // One at a time; an item another one already brought in is skipped.
        for (const id of missing) {
            if (downloads.getSnapshot().items[id]?.status === 'missing') await downloads.download(id);
        }
        setRunning(false);
    };

    const removeAll = () => {
        if (window.confirm('Remove every downloaded model and engine? You can download them again later.'))
            void downloads.removeAll(REMOVABLE_IDS);
    };

    return (
        <section
            id={DOWNLOADS_SECTION_ID}
            aria-labelledby="downloads-title"
            className="flex scroll-mt-28 flex-col gap-5"
        >
            <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                <div className="max-w-xl">
                    <h2 id="downloads-title" className="text-2xl font-semibold tracking-tight text-ink">
                        Models and engines
                    </h2>
                    <p className="mt-1 text-gray-600">
                        Some tools need a model or engine. Nothing downloads until you ask for it, and what you save
                        keeps working with the connection off. Files only come down to this browser.
                    </p>
                    <p className="mt-2 font-medium text-ink" role="status">
                        {used + others.bytes === 0 ? 'Nothing' : formatDownloadSize(used + others.bytes)} saved in this
                        browser
                        {free !== null && (
                            <span className="font-normal text-gray-600">, about {formatDownloadSize(free)} free</span>
                        )}
                    </p>
                </div>
                <div className="flex shrink-0 flex-wrap gap-2">
                    <Button
                        type="button"
                        variant="outline"
                        onClick={() => void downloadAll()}
                        disabled={running || missing.length === 0}
                    >
                        <DownloadSimple className="mr-2 size-4" weight="bold" aria-hidden="true" />
                        {running ? 'Downloading…' : 'Download all'}
                    </Button>
                    <Button
                        type="button"
                        variant="ghost"
                        onClick={removeAll}
                        disabled={running || (!saved && others.count === 0)}
                    >
                        <Trash className="mr-2 size-4" weight="bold" aria-hidden="true" />
                        Remove all
                    </Button>
                </div>
            </div>

            <HttpsNotice>
                This page is on plain HTTP, so the browser cannot keep models or engines. They download again after you
                reload, and nothing works offline. Put this site behind HTTPS to save them.
            </HttpsNotice>

            <div>
                {DOWNLOAD_GROUPS.map((group) => {
                    const ids = DOWNLOADS.filter((item) => item.group === group).map((item) => item.id);
                    const kept = ids.filter((id) => items[id]?.status === 'saved').length;
                    return (
                        <Fold
                            key={group}
                            label={
                                <span className="flex items-baseline justify-between gap-3">
                                    {group}
                                    <span className="text-[0.9375rem] font-normal text-gray-600">
                                        {kept > 0 ? `${kept} of ${ids.length} saved` : ids.length}
                                    </span>
                                </span>
                            }
                        >
                            <div className="pb-5">
                                <DownloadRows ids={ids} />
                            </div>
                        </Fold>
                    );
                })}
            </div>

            {others.count > 0 && (
                <div className="flex flex-wrap items-center justify-between gap-3 border-t border-dashed border-gray-200 pt-4 text-sm">
                    <div>
                        <h3 className="font-semibold text-ink">Other saved files</h3>
                        <p className="text-gray-600">
                            {others.count} from older versions or no longer listed, {formatDownloadSize(others.bytes)}
                        </p>
                    </div>
                    <Button type="button" variant="ghost" size="sm" onClick={() => void downloads.removeUnlisted()}>
                        Remove other files
                    </Button>
                </div>
            )}
        </section>
    );
}
