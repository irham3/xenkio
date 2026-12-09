'use client';

import { useId } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { CheckCircle, DownloadSimple, WarningCircle } from '@phosphor-icons/react/dist/ssr';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { Progress } from '@/components/ui/progress';
import { Choice } from '@/components/shared/choice';
import { StepHeading } from '@/components/tools/step-heading';
import type { RedactPdfApi } from '../hooks/use-redact-pdf';
import type { BoxColor, ExportResult, Quality } from '../types';

const formatBytes = (bytes: number) =>
    bytes < 1024 * 1024
        ? `${Math.max(1, Math.round(bytes / 1024))}\u00a0KB`
        : `${(bytes / 1024 / 1024).toFixed(1)}\u00a0MB`;

const listPages = (pages: number[]) => (pages.length === 1 ? `Page ${pages[0]}` : `Pages ${pages.join(', ')}`);

function Checked({ result }: { result: ExportResult }) {
    const { verification, flattened, reduced, ocrPages } = result;
    const { checked, leftovers } = verification;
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
                            Still readable in the new file. These are usually other copies of the same words on pages
                            without a box: find them and redact again.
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
                    {listPages(flattened)} {flattened.length === 1 ? 'is' : 'are'} now a picture with the boxes burned
                    in.
                    {reduced.length > 0 && ` ${listPages(reduced)} used a lower resolution to fit in memory.`}
                </li>
                <li>
                    {verification.metadataRemoved
                        ? 'Title, author, subject, keywords, XMP metadata, bookmarks and attachments were removed.'
                        : 'Some document metadata could not be removed.'}
                </li>
                {ocrPages.length > 0 && (
                    <li>
                        Text found by OCR was only ever in pictures, so look at those pages yourself before you share.
                    </li>
                )}
            </ul>
        </div>
    );
}

export function ExportPanel({
    api,
    quality,
    onQuality,
    color,
    onColor,
}: {
    api: RedactPdfApi;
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
            await api.exportPdf(quality, color);
        } catch {
            toast('Redaction cancelled. Nothing was downloaded.');
        }
    };

    return (
        <section className="panel space-y-4 p-4 sm:p-5" aria-labelledby={headingId}>
            <StepHeading step={3}>
                <span id={headingId}>Redact and download</span>
            </StepHeading>

            <Choice<Quality>
                legend="Quality of redacted pages"
                name="redact-quality"
                options={[
                    ['150', '150\u00a0dpi'],
                    ['200', '200\u00a0dpi'],
                    ['300', '300\u00a0dpi'],
                ]}
                value={quality}
                onChange={onQuality}
            />
            <Choice<BoxColor>
                legend="Box colour"
                name="redact-color"
                options={[
                    ['black', 'Black'],
                    ['white', 'White'],
                ]}
                value={color}
                onChange={onColor}
            />

            <p className="text-xs text-gray-600">
                Pages with a box become pictures, so their text can no longer be selected and their links stop working.
                Pages without a box stay as they are. Higher quality makes a larger file.
            </p>

            {running ? (
                <div className="space-y-2">
                    <Progress
                        role="progressbar"
                        aria-label="Redacting"
                        aria-valuemin={0}
                        aria-valuemax={exportState.total}
                        aria-valuenow={exportState.done}
                        value={(exportState.done / Math.max(1, exportState.total)) * 100}
                    />
                    <div className="flex items-center justify-between gap-3">
                        <span className="text-sm text-gray-700" aria-live="polite">
                            {exportState.done < exportState.total - 1
                                ? `Drawing page ${exportState.done + 1} of ${exportState.total - 1}`
                                : 'Building and checking the file'}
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
                        disabled={blocker !== null}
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
