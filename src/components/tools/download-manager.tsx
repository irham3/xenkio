'use client';

import { useState } from 'react';
import { DownloadSimple } from '@phosphor-icons/react/dist/ssr';
import { DownloadRows } from '@/components/tools/download-rows';
import { HttpsNotice } from '@/components/tools/https-notice';
import { Button } from '@/components/ui/button';
import { downloads } from '@/lib/downloads';
import { DOWNLOAD_GROUPS, DOWNLOADS } from '@/lib/downloads/catalog';
import { formatDownloadSize } from '@/lib/downloads/format';
import { useDownloads } from '@/lib/downloads/use-downloads';

const ALL_IDS = DOWNLOADS.map((item) => item.id);

/** Every model and engine on one page, with the space they take. */
export function DownloadManager() {
    const { items, used } = useDownloads(ALL_IDS);
    const [running, setRunning] = useState(false);
    const missing = ALL_IDS.filter((id) => items[id]?.status === 'missing');

    const downloadAll = async () => {
        setRunning(true);
        // One at a time; an item another one already brought in is skipped.
        for (const id of missing) {
            if (downloads.getSnapshot().items[id]?.status === 'missing') await downloads.download(id);
        }
        setRunning(false);
    };

    return (
        <section aria-labelledby="downloads-title" className="panel flex flex-col gap-6 p-5 sm:p-6">
            <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                <div className="max-w-xl">
                    <h2 id="downloads-title" className="text-lg font-semibold text-ink">
                        Models and engines
                    </h2>
                    <p className="mt-1 text-sm text-gray-600">
                        Some tools need a model or engine. Nothing downloads until you ask for it, and what you save
                        keeps working with the connection off. Files only come down to this browser.
                    </p>
                    <p className="mt-2 text-sm font-medium text-ink" role="status">
                        {formatDownloadSize(used)} saved in this browser
                    </p>
                </div>
                <Button
                    type="button"
                    variant="outline"
                    onClick={() => void downloadAll()}
                    disabled={running || missing.length === 0}
                    className="shrink-0"
                >
                    <DownloadSimple className="mr-2 size-4" weight="bold" aria-hidden="true" />
                    {running ? 'Downloading…' : 'Download all'}
                </Button>
            </div>

            <HttpsNotice>
                This page is on plain HTTP, so the browser cannot keep models or engines. They download again after you
                reload, and nothing works offline. Put this site behind HTTPS to save them.
            </HttpsNotice>

            {DOWNLOAD_GROUPS.map((group) => (
                <div key={group} className="flex flex-col gap-3 border-t border-dashed border-gray-200 pt-4">
                    <h3 className="font-semibold text-ink">{group}</h3>
                    <DownloadRows ids={DOWNLOADS.filter((item) => item.group === group).map((item) => item.id)} />
                </div>
            ))}
        </section>
    );
}
