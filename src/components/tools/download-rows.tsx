'use client';

import { useState } from 'react';
import { CheckCircle, DownloadSimple } from '@phosphor-icons/react/dist/ssr';
import { ConfirmDownloadDialog } from '@/components/tools/confirm-download-dialog';
import { FoldBody } from '@/components/shared/fold';
import { Button } from '@/components/ui/button';
import { Progress } from '@/components/ui/progress';
import { downloads } from '@/lib/downloads';
import { DOWNLOADS } from '@/lib/downloads/catalog';
import { formatDownloadSize } from '@/lib/downloads/format';
import type { ItemState } from '@/lib/downloads/store';
import { useDownloads } from '@/lib/downloads/use-downloads';
import { useModelsPanel, useRegisterModels } from '@/components/tools/models-context';
import { setOfflineOptOut } from '@/lib/offline-mode';
import { cn } from '@/lib/utils';

function statusLine(state: ItemState): string {
    const size = formatDownloadSize(state.size);
    if (state.note) return state.note;
    if (state.status === 'downloading') return `Downloading, ${formatDownloadSize(state.loaded)} of ${size}`;
    if (state.status === 'missing')
        return state.outdated ? `Update available · ${size}` : state.size ? size : 'Size unknown';
    // Without the Cache API (plain HTTP) a download lasts only as long as the page.
    const saved = typeof caches === 'undefined' ? 'Ready until reload' : 'Saved';
    return state.usedBy.length > 0 ? `${saved}, ${size}, part of ${state.usedBy.join(', ')}` : `${saved}, ${size}`;
}

interface RowProps {
    id: string;
    name: string;
    /** Left out where the choice above already says it. */
    purpose?: string;
    state?: ItemState;
    /** Starts on the first press: the list around it already says where downloads come from. */
    direct?: boolean;
}

export function DownloadRow({ id, name, purpose, state, direct = false }: RowProps) {
    const percent = state?.size ? Math.min(99, Math.round((state.loaded / state.size) * 100)) : 0;
    const [asking, setAsking] = useState(false);
    const panel = useModelsPanel();
    const action = state?.error ? 'Try again' : state?.outdated ? 'Update' : 'Download';

    return (
        <li className="flex flex-col py-3 first:pt-0 last:pb-0">
            <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2">
                <div className="min-w-0 flex-1 basis-36 text-sm [overflow-wrap:anywhere]">
                    <p className="font-medium text-ink">{name}</p>
                    {purpose && <p className="text-gray-600">{purpose}</p>}
                    <p
                        className={cn(
                            'flex items-center gap-1.5 text-gray-600',
                            state?.status === 'saved' && 'text-ink',
                        )}
                    >
                        {state?.status === 'saved' && (
                            <CheckCircle
                                className="size-4 shrink-0 text-primary-600"
                                weight="fill"
                                aria-hidden="true"
                            />
                        )}
                        {state ? statusLine(state) : 'Checking…'}
                    </p>
                </div>
                {state && (
                    <div className="flex shrink-0 gap-2">
                        {state.status === 'missing' && (
                            <Button
                                type="button"
                                variant="outline"
                                size="sm"
                                onClick={() => (direct ? void downloads.download(id) : setAsking(true))}
                                aria-label={`${action}: ${name}`}
                            >
                                <DownloadSimple className="mr-2 size-4" weight="bold" aria-hidden="true" />
                                {action}
                            </Button>
                        )}
                        {state.status === 'downloading' && (
                            <Button
                                type="button"
                                variant="outline"
                                size="sm"
                                onClick={() => downloads.cancel(id)}
                                aria-label={`Cancel: ${name}`}
                            >
                                Cancel
                            </Button>
                        )}
                        {state.status !== 'downloading' && state.removable && (
                            <Button
                                type="button"
                                variant="ghost"
                                size="sm"
                                onClick={() => {
                                    // Removing the saved pages is a no to saving them again unasked.
                                    if (id === 'app') setOfflineOptOut(true);
                                    void downloads.remove(id);
                                }}
                                aria-label={`Remove: ${name}`}
                            >
                                Remove
                            </Button>
                        )}
                    </div>
                )}
            </div>
            <FoldBody open={state?.status === 'downloading'}>
                <Progress
                    value={percent}
                    role="progressbar"
                    aria-label={`${name} download`}
                    aria-valuenow={percent}
                    aria-valuemin={0}
                    aria-valuemax={100}
                />
            </FoldBody>
            {state?.error && (
                <p role="alert" className="mt-2 text-sm text-error-600">
                    {state.error}
                </p>
            )}
            <ConfirmDownloadDialog
                open={asking}
                onOpenChange={setAsking}
                name={name}
                bytes={state?.size ?? 0}
                sources={state?.sources}
                confirmLabel={action}
                onConfirm={() => {
                    if (id === 'app') setOfflineOptOut(false);
                    // The panel closes by itself once nothing is missing; a download the person started
                    // keeps it open, so they see it finish instead of the panel snapping shut.
                    panel?.setChoice(true);
                    void downloads.download(id);
                }}
            />
        </li>
    );
}

/** Every row in full: the Models panel and My desk. Nothing is fetched until a row's button is used. */
export function DownloadRowList({ ids, className, compact }: { ids: string[]; className?: string; compact?: boolean }) {
    const { items } = useDownloads(ids);

    return (
        <ul className={cn('flex flex-col divide-y divide-dashed divide-gray-200', className)}>
            {ids.map((id) => {
                const item = DOWNLOADS.find((entry) => entry.id === id);
                const purpose = compact ? undefined : item?.purpose;
                return item && <DownloadRow key={id} id={id} name={item.name} purpose={purpose} state={items[id]} />;
            })}
        </ul>
    );
}

/**
 * In a tool page the Models panel at the top holds the download buttons. Here only what the panel cannot say next to
 * the controls shows: why this device cannot use a model, or that everything needed is saved.
 */
function ModelsStatus({ ids, className }: { ids: string[]; className?: string }) {
    const { items } = useDownloads(ids);
    if (ids.some((id) => !items[id])) return null;
    const needed = ids.filter((id) => items[id]?.status !== 'saved');
    if (needed.length === 0) {
        return (
            <p className={cn('flex items-center gap-1.5 text-sm text-gray-600', className)}>
                <CheckCircle className="size-4 shrink-0 text-primary-600" weight="fill" aria-hidden="true" />
                {typeof caches === 'undefined' ? 'Ready until reload' : 'Saved in this browser'}
            </p>
        );
    }
    const note = needed.map((id) => items[id]?.note).find(Boolean);
    return note ? <p className={cn('text-sm text-gray-600', className)}>{note}</p> : null;
}

/** What a tool offers to download. Inside a tool page the Models panel lists it; elsewhere the rows show in full. */
export function DownloadRows(props: { ids: string[]; className?: string; compact?: boolean }) {
    const panel = useModelsPanel();
    useRegisterModels(props.ids);
    return panel ? <ModelsStatus ids={props.ids} className={props.className} /> : <DownloadRowList {...props} />;
}
