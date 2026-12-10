'use client';

import { useId } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { CheckCircle, DownloadSimple, WarningCircle } from '@phosphor-icons/react/dist/ssr';
import { toast } from 'sonner';
import { DownloadRows } from '@/components/tools/download-rows';
import { Button } from '@/components/ui/button';
import { Progress } from '@/components/ui/progress';
import { Choice } from '@/components/shared/choice';
import { StepHeading } from '@/components/tools/step-heading';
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
        <div className="space-y-3 text-sm text-gray-700">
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
            <ul className="space-y-1 border-t border-dashed border-gray-200 pt-3">
                <li>
                    {listPages(redacted)}:{' '}
                    {flattened.length > 0
                        ? 'now pictures with the boxed content removed.'
                        : 'boxed content cut out, the rest stays selectable text.'}
                </li>
                <li>
                    Size: {formatBytes(inputSize)} before, {formatBytes(bytes.byteLength)} after.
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
        <section className="panel space-y-4 p-4 sm:p-5" aria-labelledby={headingId}>
            <StepHeading step={3}>
                <span id={headingId}>Redact and download</span>
            </StepHeading>

            <Choice<Method>
                legend="Method"
                name="redact-method"
                options={[
                    ['remove', 'Remove text'],
                    ['flatten', 'Flatten pages'],
                ]}
                value={method}
                onChange={onMethod}
            />
            {method === 'flatten' && (
                <Choice<Quality>
                    legend="Picture quality"
                    name="redact-quality"
                    options={[
                        ['150', '150\u00a0dpi'],
                        ['200', '200\u00a0dpi'],
                        ['300', '300\u00a0dpi'],
                    ]}
                    value={quality}
                    onChange={onQuality}
                />
            )}
            <Choice<BoxColor>
                legend="Fill the boxes"
                name="redact-color"
                options={[
                    ['black', 'Black'],
                    ['white', 'Leave blank'],
                ]}
                value={color}
                onChange={onColor}
            />

            <p className="text-xs text-gray-600">
                {method === 'remove'
                    ? 'Text and picture pixels under each box are cut out, and so is any drawing a box touches. Other text stays selectable.'
                    : 'The same cut, then pages with a box become pictures: nothing on them can be selected or searched. Larger file.'}
            </p>

            <DownloadRows ids={['mupdf']} compact className="border-t border-dashed border-gray-200 pt-3" />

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
                        <span className="text-sm text-gray-700" aria-live="polite">
                            {STAGES[exportState.stage][1]}
                        </span>
                        <Button variant="outline" onClick={api.cancel}>
                            Cancel
                        </Button>
                    </div>
                </div>
            ) : (
                <div className="space-y-2">
                    <Button
                        className="w-full font-semibold"
                        disabled={blocker !== null || !api.engineSaved}
                        aria-describedby={blocker ? blockerId : undefined}
                        onClick={() => void start()}
                    >
                        <DownloadSimple className="mr-2 size-4" weight="bold" aria-hidden="true" />
                        Redact and download
                    </Button>
                    {blocker && (
                        <p id={blockerId} className="text-sm text-gray-700">
                            {blocker}
                        </p>
                    )}
                </div>
            )}

            {exportState.status === 'error' && (
                <p role="alert" className="text-sm text-error-700">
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
                        className="space-y-3 border-t border-dashed border-gray-200 pt-4"
                        role="status"
                    >
                        <div className="flex flex-wrap items-center justify-between gap-2">
                            <p
                                className="min-w-0 truncate text-sm font-medium text-ink"
                                title={exportState.result.name}
                            >
                                {exportState.result.name}{' '}
                                <span className="font-mono font-normal text-gray-600">
                                    {formatBytes(exportState.result.bytes.byteLength)}
                                </span>
                            </p>
                            <Button variant="outline" size="sm" className="min-h-11" onClick={api.downloadAgain}>
                                Download again
                            </Button>
                        </div>
                        <Checked result={exportState.result} />
                    </motion.div>
                )}
            </AnimatePresence>
        </section>
    );
}
