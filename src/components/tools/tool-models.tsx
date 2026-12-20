'use client';

import Link from 'next/link';
import { CaretDown, CheckCircle, Cube } from '@phosphor-icons/react/dist/ssr';
import { DownloadRowList } from '@/components/tools/download-rows';
import { DOWNLOADS_SECTION_ID, MODELS_PANEL_ID, useModelsPanel } from '@/components/tools/models-context';
import { formatDownloadSize } from '@/lib/downloads/format';
import { useDownloads } from '@/lib/downloads/use-downloads';
import { cn } from '@/lib/utils';

/** The one place a tool's models and engines are saved or removed, at the top of the page. */
export function ToolModels() {
    const panel = useModelsPanel();
    const ids = panel?.ids ?? [];
    const { items } = useDownloads(ids);
    if (!panel || ids.length === 0) return null;

    const states = ids.map((id) => items[id]);
    const saved = states.filter((state) => state?.status === 'saved').length;
    const waiting = states.filter((state) => state?.status === 'missing' || state?.status === 'downloading');
    const pending = waiting[0];
    const checking = states.some((state) => !state);
    const blocked = states.some((state) => state?.status === 'unavailable');
    const open = panel.choice ?? (waiting.length > 0 || blocked);
    const summary = () => {
        if (checking) return 'Checking this browser…';
        if (waiting.some((state) => state?.error)) return 'Download interrupted';
        if (waiting.some((state) => state?.status === 'downloading')) return 'Downloading…';
        if (waiting.length > 1) return `${waiting.length} downloads available`;
        if (pending)
            return pending.size && !open ? `${formatDownloadSize(pending.size)} to download` : 'One-time download';
        if (blocked) return 'Check device support';
        return typeof caches === 'undefined' ? 'Ready until reload' : 'Saved in this browser';
    };
    const ready = saved === ids.length;

    return (
        <div className="mx-auto w-full max-w-[74rem] px-4 pt-4 sm:px-8 print:hidden">
            <section id={MODELS_PANEL_ID} aria-label="Models and engines" className="panel scroll-mt-24">
                <button
                    type="button"
                    aria-expanded={open}
                    aria-controls={open ? `${MODELS_PANEL_ID}-body` : undefined}
                    onClick={() => panel.setChoice(!open)}
                    className="flex min-h-14 w-full items-center gap-3 px-4 text-left sm:px-5"
                >
                    <Cube className="size-5 shrink-0 text-gray-600" weight="bold" aria-hidden="true" />
                    <span className="min-w-0 flex-1">
                        <span className="block font-medium text-ink">Models and engines</span>
                        <span role="status" className="flex items-center gap-1.5 text-sm text-gray-600">
                            {ready && (
                                <CheckCircle
                                    className="size-4 shrink-0 text-primary-600"
                                    weight="fill"
                                    aria-hidden="true"
                                />
                            )}
                            {summary()}
                        </span>
                    </span>
                    <CaretDown
                        className={cn('size-4 shrink-0 transition-transform', open && 'rotate-180')}
                        weight="bold"
                        aria-hidden="true"
                    />
                </button>
                {open && (
                    <div
                        id={`${MODELS_PANEL_ID}-body`}
                        className="flex flex-col gap-2 border-t border-gray-200 px-4 py-3 sm:px-5"
                    >
                        <DownloadRowList ids={ids} compact />
                        <Link
                            href={`/my-desk#${DOWNLOADS_SECTION_ID}`}
                            className="self-start text-sm font-semibold text-brand underline underline-offset-4"
                        >
                            Manage downloads
                        </Link>
                    </div>
                )}
            </section>
        </div>
    );
}
