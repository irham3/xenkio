'use client';

import { useCallback, useEffect, useRef, useState, type ReactNode } from 'react';
import Link from 'next/link';
import { useDropzone, type Accept } from '@/lib/file-drop';
import { motion } from 'motion/react';
import { ArrowCounterClockwise, DownloadSimple, Plus, UploadSimple } from '@phosphor-icons/react/dist/ssr';
import { Button } from '@/components/ui/button';
import { DriveLinkImport } from '@/components/shared';
import { BatchList } from '@/components/tools/batch-list';
import { StepHeading } from '@/components/tools/step-heading';
import { useBatch, type BatchItem, type BatchJob } from '@/hooks/use-batch';
import { downloadAll } from '@/lib/batch-download';
import { formatSize } from '@/features/merge-pdf/lib/pdf-utils';
import { useLeaveGuard } from '@/lib/leave-guard';
import { ENCRYPTED_MESSAGE, describeStampError, stampFile, type PrepareStamper, type StampResult } from '../lib/stamp';
import { OverlayPreview } from './overlay-preview';

/** Settings must rest this long before every file is stamped again. */
const RERUN_DELAY_MS = 300;

const PDF_ACCEPT: Accept = { 'application/pdf': ['.pdf'] };

interface OverlayWorkspaceProps {
    /** Null while the settings cannot be applied yet; `problem` says why. */
    prepare: PrepareStamper | null;
    problem: string | null;
    pagesFor: (pageCount: number) => number[];
    /** Step 2 heading, for example "Set numbers". */
    settingsTitle: string;
    settings: ReactNode;
    /** Shown when any setting differs from its default. */
    onReset?: () => void;
    outputName: (file: File) => string;
    zipName: string;
    /** One line for a finished file, for example "12 pages, 11 numbered". */
    describeResult: (result: StampResult) => string;
    /** Extra file types the page accepts when dropped (an image for a watermark). */
    extraAccept?: Accept;
    onExtraFiles?: (files: File[]) => void;
}

const isPdf = (file: File) => file.type === 'application/pdf' || file.name.toLowerCase().endsWith('.pdf');

export function OverlayWorkspace({
    prepare,
    problem,
    pagesFor,
    settingsTitle,
    settings,
    onReset,
    outputName,
    zipName,
    describeResult,
    extraAccept,
    onExtraFiles,
}: OverlayWorkspaceProps) {
    // Files run one at a time in list order, so the ones before a file are finished when it starts.
    // Their carries are kept by file, since results are cleared while the batch is stamped again.
    const carries = useRef(new Map<File, number>());
    const offsetBefore = (files: File[]) => files.reduce((sum, file) => sum + (carries.current.get(file) ?? 0), 0);

    const process = useCallback(
        async (file: File, { signal, report, before }: BatchJob): Promise<StampResult> => {
            if (!prepare) throw new Error(problem ?? 'Finish the settings first.');
            const offset = offsetBefore(before);
            carries.current.delete(file);
            try {
                const result = await stampFile(file, prepare, offset, signal, report);
                carries.current.set(file, result.carry);
                return result;
            } catch (error) {
                const message = describeStampError(error);
                // Locked files are expected; anything else is worth a log.
                if (!signal.aborted && message !== ENCRYPTED_MESSAGE) console.error(error);
                throw new Error(message);
            }
        },
        [prepare, problem],
    );

    const batch = useBatch<StampResult>(process, { concurrency: 1, autoStart: prepare !== null });
    const { items, add, start, reset, remove, cancelOne, cancelAll, clear, isBusy, done } = batch;
    const offsetFor = (id: string) =>
        offsetBefore(
            items
                .slice(
                    0,
                    items.findIndex((item) => item.id === id),
                )
                .map((item) => item.file),
        );
    // Counts run through the whole list, so a retried or removed file stamps all of them again.
    const restart = () => {
        cancelAll();
        start();
    };
    // Removing a file shifts every count after it, so the rest are stamped again.
    const removeFile = (id: string) => {
        const shifts = items.some((item) => item.id !== id && (carries.current.get(item.file) ?? 0) > 0);
        const gone = items.find((item) => item.id === id);
        if (gone) carries.current.delete(gone.file);
        remove(id);
        if (shifts && prepare) restart();
    };
    useLeaveGuard(isBusy, cancelAll);

    // New settings make every result stale: stamp each file again once they settle.
    const settled = useRef(prepare);
    useEffect(() => {
        if (prepare === settled.current) return;
        const timer = setTimeout(() => {
            settled.current = prepare;
            cancelAll();
            if (prepare) start();
            else reset();
        }, RERUN_DELAY_MS);
        return () => clearTimeout(timer);
    }, [prepare, cancelAll, start, reset]);

    const [rejected, setRejected] = useState<string | null>(null);
    const onDrop = useCallback(
        (accepted: File[], rejections: { file: File }[]) => {
            const pdfs = accepted.filter(isPdf);
            const extra = accepted.filter((file) => !isPdf(file));
            add(pdfs);
            if (extra.length) onExtraFiles?.(extra);
            setRejected(
                rejections.length
                    ? `${rejections.map(({ file }) => file.name).join(', ')} ${rejections.length === 1 ? 'is' : 'are'} not a PDF${extraAccept ? ' or a PNG or JPG image' : ''}, so ${rejections.length === 1 ? 'it was' : 'they were'} skipped.`
                    : null,
            );
        },
        [add, onExtraFiles, extraAccept],
    );
    const { getRootProps, getInputProps, isDragActive, open } = useDropzone({
        onDrop,
        accept: { ...PDF_ACCEPT, ...extraAccept },
        multiple: true,
        noClick: true,
        noKeyboard: true,
    });

    const finished = done.flatMap(({ file, result }) =>
        // A file with nothing stamped would be an unchanged copy, so it is not offered.
        result && result.stampedPages > 0 ? [{ name: outputName(file), blob: result.blob }] : [],
    );
    const encrypted = items.some((item) => item.status === 'error' && item.error === ENCRYPTED_MESSAGE);
    const working = items.filter((item) => item.status === 'queued' || item.status === 'processing').length;

    const renderDone = ({ file, result }: BatchItem<StampResult>) =>
        result && (
            <>
                <span className="min-w-0 flex-1 text-sm text-gray-700">
                    {describeResult(result)}
                    <span className="block font-mono text-xs tabular-nums text-gray-600">
                        {formatSize(file.size)} → {formatSize(result.blob.size)}
                    </span>
                </span>
                <Button
                    size="sm"
                    variant="outline"
                    onClick={() => downloadAll([{ name: outputName(file), blob: result.blob }], outputName(file))}
                >
                    <DownloadSimple className="mr-1.5 size-4" weight="bold" aria-hidden />
                    Download
                </Button>
            </>
        );

    return (
        <div {...getRootProps({ className: 'relative w-full space-y-6 outline-none' })}>
            <input {...getInputProps()} />
            {isDragActive && (
                <div
                    aria-hidden="true"
                    className="pointer-events-none absolute -inset-3 z-20 flex items-start justify-center rounded-[1.25rem] border-2 border-dashed border-primary bg-primary-50/80 pt-24"
                >
                    <p className="rounded-full bg-surface px-4 py-2 text-sm font-medium text-ink shadow-soft">
                        Drop to add {extraAccept ? 'PDFs or an image' : 'PDFs'}
                    </p>
                </div>
            )}

            <section aria-labelledby="overlay-step-files" className="space-y-4">
                <StepHeading step={1}>
                    <span id="overlay-step-files">Choose PDFs</span>
                </StepHeading>
                {items.length === 0 ? (
                    <button
                        type="button"
                        onClick={open}
                        className="dropzone flex w-full cursor-pointer flex-col items-center justify-center gap-4 px-6 py-12 text-center focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2"
                    >
                        <UploadSimple className="size-10 text-brand" weight="bold" aria-hidden />
                        <span className="space-y-2">
                            <span className="block text-lg font-semibold text-ink">Select PDF files</span>
                            <span className="block text-gray-600">or drop them anywhere on this page</span>
                        </span>
                        <span className="btn-primary">
                            <Plus className="size-4" weight="bold" aria-hidden />
                            Select PDF files
                        </span>
                    </button>
                ) : (
                    <div className="space-y-3">
                        <BatchList
                            items={items}
                            renderDone={renderDone}
                            onRemove={removeFile}
                            onRetry={restart}
                            onCancel={cancelOne}
                            onClear={clear}
                        />
                        <Button type="button" variant="outline" onClick={open}>
                            <Plus className="mr-2 size-4" weight="bold" aria-hidden />
                            Add more PDFs
                        </Button>
                    </div>
                )}
                {rejected && (
                    <p role="alert" className="text-sm text-error-600">
                        {rejected}
                    </p>
                )}
                {encrypted && (
                    <p role="alert" className="text-sm text-gray-700">
                        A password-protected PDF can&rsquo;t be changed here. Remove the password with{' '}
                        <Link
                            href="/tools/protect-unlock-pdf"
                            className="rounded-sm font-medium text-primary-800 underline hover:text-primary-900 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                        >
                            Protect / Unlock PDF
                        </Link>
                        , then add the unlocked copy.
                    </p>
                )}
                <DriveLinkImport onFile={(file) => add([file])} disabled={isBusy} />
            </section>

            {items.length > 0 && (
                <motion.div
                    initial={{ opacity: 0, y: 8 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ duration: 0.25, ease: [0.16, 1, 0.3, 1] }}
                    className="grid items-start gap-6 lg:grid-cols-[minmax(0,1fr)_22rem]"
                >
                    <OverlayPreview files={items} prepare={prepare} pagesFor={pagesFor} offsetFor={offsetFor} />

                    <div className="space-y-6">
                        <section aria-labelledby="overlay-step-settings" className="panel space-y-5 p-5">
                            <StepHeading step={2}>
                                <span id="overlay-step-settings">{settingsTitle}</span>
                            </StepHeading>
                            {settings}
                            {problem && (
                                <p role="alert" className="rounded-lg bg-washi-deep px-3 py-2 text-sm text-ink">
                                    {problem}
                                </p>
                            )}
                            {onReset && (
                                <Button type="button" variant="outline" className="w-full" onClick={onReset}>
                                    <ArrowCounterClockwise className="mr-2 size-4" weight="bold" aria-hidden />
                                    Reset to defaults
                                </Button>
                            )}
                        </section>

                        <section aria-labelledby="overlay-step-download" className="panel space-y-4 p-5">
                            <StepHeading step={3}>
                                <span id="overlay-step-download">Download</span>
                            </StepHeading>
                            <p className="text-sm text-gray-700" aria-live="polite">
                                {problem
                                    ? 'Finish the settings above to get your files.'
                                    : working > 0
                                      ? `Applying your settings to ${working} ${working === 1 ? 'file' : 'files'}…`
                                      : `${finished.length} of ${items.length} ${items.length === 1 ? 'file' : 'files'} ready`}
                            </p>
                            <div className="flex flex-wrap gap-3">
                                <Button
                                    type="button"
                                    size="lg"
                                    className="h-12 flex-1"
                                    disabled={finished.length === 0 || prepare === null}
                                    onClick={() => downloadAll(finished, zipName)}
                                >
                                    <DownloadSimple className="mr-2 size-5" weight="bold" aria-hidden />
                                    {finished.length > 1 ? 'Download all (ZIP)' : 'Download PDF'}
                                </Button>
                                {isBusy && (
                                    <Button
                                        type="button"
                                        size="lg"
                                        variant="outline"
                                        className="h-12"
                                        onClick={cancelAll}
                                    >
                                        Cancel
                                    </Button>
                                )}
                            </div>
                        </section>
                    </div>
                </motion.div>
            )}
        </div>
    );
}
