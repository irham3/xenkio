'use client';

import { usePathname } from 'next/navigation';
import { CaretDown, CheckCircle, Cube } from '@phosphor-icons/react/dist/ssr';
import { FoldBody } from '@/components/shared/fold';
import { DownloadRowList } from '@/components/tools/download-rows';
import { MODELS_PANEL_ID, useModelsPanel } from '@/components/tools/models-context';
import { downloadsOf, needsDownload } from '@/lib/downloads/by-tool';
import { formatDownloadSize } from '@/lib/downloads/format';
import { useDownloads } from '@/lib/downloads/use-downloads';
import { openModelsDrawer } from '@/lib/models-drawer';
import { cn } from '@/lib/utils';

/** The one place a tool's models and engines are saved or removed, at the top of the page. */
export function ToolModels() {
    const pathname = usePathname();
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
    // A download the tool can do without stays folded; one it needs is in the open.
    const uses = downloadsOf(pathname.replace('/tools/', ''));
    const needed = !uses || needsDownload(uses);
    const open = panel.choice ?? (needed && (waiting.length > 0 || blocked));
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
    const bodyId = `${MODELS_PANEL_ID}-body`;
    const ready = saved === ids.length;

    return (
        <section
            id={MODELS_PANEL_ID}
            data-idle=""
            aria-label="Models and engines"
            className="mb-6 scroll-mt-28 border-b border-dashed border-gray-300 pb-2 print:hidden"
        >
            <button
                type="button"
                aria-expanded={open}
                aria-controls={bodyId}
                onClick={() => panel.setChoice(!open)}
                className="flex min-h-12 w-full items-center gap-3 pr-6 text-left active:scale-100!"
            >
                <Cube className="size-5 shrink-0 text-gray-700" weight="bold" aria-hidden="true" />
                <span className="flex min-w-0 flex-1 flex-wrap items-baseline gap-x-3">
                    <span className="font-medium text-ink">Models and engines</span>
                    <span role="status" className="flex items-center gap-1.5 text-[0.9375rem] text-gray-700">
                        {ready && (
                            <CheckCircle
                                className="size-4 shrink-0 self-center text-primary-600"
                                weight="fill"
                                aria-hidden="true"
                            />
                        )}
                        {summary()}
                    </span>
                </span>
                <CaretDown
                    className={cn('size-4 shrink-0 transition-transform duration-300', open && 'rotate-180')}
                    weight="bold"
                    aria-hidden="true"
                />
            </button>
            <FoldBody id={bodyId} open={open}>
                <div className="flex flex-col gap-1 pt-2 pb-1">
                    <DownloadRowList ids={ids} compact />
                    <button type="button" onClick={openModelsDrawer} className="link-action self-start">
                        All models on this device
                    </button>
                </div>
            </FoldBody>
        </section>
    );
}
