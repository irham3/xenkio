'use client';

import { useId } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { CheckCircle, DownloadSimple, WarningCircle } from '@phosphor-icons/react/dist/ssr';
import { toast } from 'sonner';
import { DownloadRows } from '@/components/tools/download-rows';
import { Progress } from '@/components/ui/progress';
import { FoldBody } from '@/components/shared/fold';
import { Choices } from '@/components/tools/spread';
import type { RedactPdfApi } from '../hooks/use-redact-pdf';
import type { BoxColor, ExportResult, ExportStage, Method, Quality } from '../types';

const formatBytes = (bytes: number) =>
    bytes < 1024 * 1024
        ? `${Math.max(1, Math.round(bytes / 1024))}\u00a0KB`
        : `${(bytes / 1024 / 1024).toFixed(1)}\u00a0MB`;

const listPages = (pages: number[]) => (pages.length === 1 ? `Page ${pages[0]}` : `Pages ${pages.join(', ')}`);

/** What the file carried besides its pages, as short sentences. */
function removedItems({ removed }: ExportResult): string[] {
    const items: string[] = [];
    if (removed.metadata.length > 0) items.push(`Document details: ${removed.metadata.join(', ')}`);
    if (removed.outline > 0) items.push(`Bookmarks: ${removed.outline}`);
    if (removed.attachments.length > 0) items.push(`Attached files: ${removed.attachments.join(', ')}`);
    if (removed.scripts) items.push('Scripts');
    if (removed.tags) items.push('Accessibility tags, which can repeat hidden text');
    if (removed.comments > 0) items.push(`Comments: ${removed.comments}, drawn onto the page first`);
    if (removed.formFields > 0) items.push(`Form fields: ${removed.formFields}, drawn onto the page first`);
    if (removed.hiddenLayers.length > 0) {
        items.push(`Layers that were hidden and are now shown: ${removed.hiddenLayers.join(', ')}`);
    }
    return items;
}

function Checked({ result }: { result: ExportResult }) {
    const { verification, flattened, redacted, inputSize, bytes, ocrPages } = result;
    const { checked, leftovers } = verification;
    const items = removedItems(result);
    return (
        <div className="space-y-3 text-gray-700">
            {leftovers.length === 0 ? (
                <p className="flex gap-2 text-ink">
                    <CheckCircle className="mt-0.5 size-5 shrink-0 text-success-600" weight="bold" aria-hidden="true" />
                    <span>
                        {checked === 0
                            ? 'Checked the new file. The boxes covered no readable text, so there were no terms to look for.'
                            : `Checked the new file: none of the ${checked} redacted ${checked === 1 ? 'term remains' : 'terms remain'} in its text.`}
                    </span>
                </p>
            ) : (
                <div className="flex gap-2 text-ink">
                    <WarningCircle className="mt-0.5 size-5 shrink-0 text-error-600" weight="bold" aria-hidden="true" />
                    <div className="space-y-1">
                        <p>
                            Still readable in the new file. These are usually other copies of the same words without a
                            box: find them and redact again.
                        </p>
                        <ul className="space-y-0.5">
                            {leftovers.map((leftover) => (
                                <li key={leftover.term}>
                                    <span className="font-mono">{leftover.term}</span>{' '}
                                    <span className="text-gray-600">
                                        {leftover.pages.length > 0
                                            ? listPages(leftover.pages).toLowerCase()
                                            : 'in data outside the page text'}
                                    </span>
                                </li>
                            ))}
                        </ul>
                    </div>
                </div>
            )}
            <ul className="space-y-1 border-t border-dashed border-gray-300 pt-3">
                <li>
                    {listPages(redacted)}:{' '}
                    {flattened.length > 0
                        ? 'now pictures with the boxed content removed.'
                        : 'boxed content cut out, the rest stays selectable text.'}
                </li>
                <li>
                    {formatBytes(inputSize)} became {formatBytes(bytes.byteLength)}.
                </li>
                {!verification.metadataRemoved && <li>Some document metadata could not be removed.</li>}
                {ocrPages.length > 0 && (
                    <li>
                        Text found by OCR was only ever in pictures, so look at those pages yourself before you share.
                    </li>
                )}
            </ul>
            {items.length > 0 && (
                <div className="space-y-1">
                    <p className="font-medium text-ink">Also removed</p>
                    <ul className="space-y-1">
                        {items.map((item) => (
                            <li key={item}>{item}</li>
                        ))}
                    </ul>
                </div>
            )}
        </div>
    );
}

const STAGES: Record<ExportStage, [number, string]> = {
    engine: [15, 'Starting the redaction engine'],
    redacting: [55, 'Removing the boxed content'],
    checking: [85, 'Checking the new file'],
};

export function ExportPanel({
    api,
    method,
    onMethod,
    quality,
    onQuality,
    color,
    onColor,
}: {
    api: RedactPdfApi;
    method: Method;
    onMethod: (method: Method) => void;
    quality: Quality;
    onQuality: (quality: Quality) => void;
    color: BoxColor;
    onColor: (color: BoxColor) => void;
}) {
    const headingId = useId();
    const blockerId = useId();
    const { exportState, boxes, candidates } = api;
    const running = exportState.status === 'running';
    const blocker =
        candidates.length > 0
            ? `Redact or skip the ${candidates.length} found ${candidates.length === 1 ? 'match' : 'matches'} first.`
            : boxes.length === 0
              ? 'Add at least one box first.'
              : null;

    const start = async () => {
        try {
            await api.exportPdf(method, quality, color);
        } catch {
            toast('Redaction cancelled. Nothing was downloaded.');
        }
    };

    return (
        <section className="space-y-4" aria-labelledby={headingId}>
            <h2 className="text-xl font-semibold text-ink" id={headingId}>
                Redact and download
            </h2>

            <Choices<Method>
                legend="Method"
                showLegend
                name="redact-method"
                options={[
                    { value: 'remove', label: 'Remove text' },
                    { value: 'flatten', label: 'Flatten pages' },
                ]}
                value={method}
                onChange={onMethod}
            />
            <FoldBody open={method === 'flatten'}>
                <Choices<Quality>
                    legend="Picture quality"
                    showLegend
                    name="redact-quality"
                    options={[
                        { value: '150', label: '150\u00a0dpi' },
                        { value: '200', label: '200\u00a0dpi' },
                        { value: '300', label: '300\u00a0dpi' },
                    ]}
                    value={quality}
                    onChange={onQuality}
                />
            </FoldBody>
            <Choices<BoxColor>
                legend="Fill the boxes"
                showLegend
                name="redact-color"
                options={[
                    { value: 'black', label: 'Black' },
                    { value: 'white', label: 'Leave blank' },
                ]}
                value={color}
                onChange={onColor}
            />

            <p className="text-[0.9375rem] text-gray-600">
                {method === 'remove'
                    ? 'Text and picture pixels under each box are cut out, and so is any drawing a box touches. Other text stays selectable.'
                    : 'The same cut, then pages with a box become pictures: nothing on them can be selected or searched. Larger file.'}
            </p>

            <DownloadRows ids={['mupdf']} compact className="border-t border-dashed border-gray-300 pt-3" />

            {running ? (
                <div className="space-y-2">
                    <Progress
                        role="progressbar"
                        aria-label="Redacting"
                        aria-valuemin={0}
                        aria-valuemax={100}
                        aria-valuenow={STAGES[exportState.stage][0]}
                        value={STAGES[exportState.stage][0]}
                    />
                    <div className="flex items-center justify-between gap-3">
                        <span className="text-gray-700" aria-live="polite">
                            {STAGES[exportState.stage][1]}
                        </span>
                        <button type="button" className="btn-secondary" onClick={api.cancel}>
                            Cancel
                        </button>
                    </div>
                </div>
            ) : (
                <div className="space-y-2">
                    <button
                        type="button"
                        className="btn-primary min-h-12 w-full"
                        disabled={blocker !== null || !api.engineSaved}
                        aria-describedby={blocker ? blockerId : undefined}
                        onClick={() => void start()}
                    >
                        <DownloadSimple className="size-5" weight="bold" aria-hidden="true" />
                        Redact and download
                    </button>
                    {blocker && (
                        <p id={blockerId} className="text-gray-700">
                            {blocker}
                        </p>
                    )}
                </div>
            )}

            {exportState.status === 'error' && (
                <p role="alert" className="text-error-600">
                    {exportState.message}
                </p>
            )}

            <AnimatePresence>
                {exportState.status === 'done' && (
                    <motion.div
                        key="result"
                        initial={{ opacity: 0, y: 8 }}
                        animate={{ opacity: 1, y: 0 }}
                        exit={{ opacity: 0 }}
                        transition={{ duration: 0.2, ease: 'easeOut' }}
                        className="space-y-3 border-t border-dashed border-gray-300 pt-4"
                        role="status"
                    >
                        <div className="flex flex-wrap items-center justify-between gap-2">
                            <p className="min-w-0 truncate font-medium text-ink" title={exportState.result.name}>
                                {exportState.result.name}{' '}
                                <span className="font-normal text-gray-600">
                                    {formatBytes(exportState.result.bytes.byteLength)}
                                </span>
                            </p>
                            <button type="button" className="btn-secondary" onClick={api.downloadAgain}>
                                Download again
                            </button>
                        </div>
                        <Checked result={exportState.result} />
                    </motion.div>
                )}
            </AnimatePresence>
        </section>
    );
}
