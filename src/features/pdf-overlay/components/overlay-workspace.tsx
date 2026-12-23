'use client';

import { useCallback, useEffect, useRef, useState, type ReactNode } from 'react';
import Link from 'next/link';
import { useDropzone, type Accept } from '@/lib/file-drop';
import { DownloadSimple } from '@phosphor-icons/react/dist/ssr';
import { Button } from '@/components/ui/button';
import { ErrorSlip } from '@/components/tools/spread';
import { AddFiles, StartSheet } from '@/components/tools/start-sheet';
import { BatchList } from '@/components/tools/batch-list';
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
    /** The picture on the start sheet. */
    scene: ReactNode;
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
    scene,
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
    const { items, add, start, reset, remove, cancelOne, cancelAll, isBusy, done } = batch;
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
    const dropzone = useDropzone({
        onDrop,
        accept: { ...PDF_ACCEPT, ...extraAccept },
        multiple: true,
        noClick: true,
        noKeyboard: true,
    });

    const { getRootProps, getInputProps, isDragActive } = dropzone;
    const adder = useDropzone({ onDrop, accept: PDF_ACCEPT, multiple: true });

    const finished = done.flatMap(({ file, result }) =>
        // A file with nothing stamped would be an unchanged copy, so it is not offered.
        result && result.stampedPages > 0 ? [{ name: outputName(file), blob: result.blob }] : [],
    );
    const encrypted = items.some((item) => item.status === 'error' && item.error === ENCRYPTED_MESSAGE);
    const working = items.filter((item) => item.status === 'queued' || item.status === 'processing').length;

    const renderDone = ({ file, result }: BatchItem<StampResult>) =>
        result && (
            <>
                <span className="min-w-0 flex-1 text-[0.9375rem] text-ink">
                    {describeResult(result)}
                    <span className="block text-gray-600 tabular-nums">
                        {formatSize(file.size)} became {formatSize(result.blob.size)}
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

    const rejectedAlert = rejected && <ErrorSlip>{rejected}</ErrorSlip>;

    if (items.length === 0) {
        return (
            <div className="space-y-4">
                <StartSheet
                    dropzone={dropzone}
                    title="Drop PDF files here"
                    hint={extraAccept ? 'PDFs, plus a PNG or JPG to use as the watermark' : 'One PDF or many'}
                    action="Choose PDF files"
                    onFiles={(files) => onDrop(files, [])}
                    sample={{ label: 'Try a sample contract', files: ['contract'] }}
                    scene={scene}
                />
                {rejectedAlert}
            </div>
        );
    }

    return (
        <div {...getRootProps({ className: 'relative w-full outline-none' })}>
            <input {...getInputProps()} />
            {isDragActive && (
                <div
                    aria-hidden="true"
                    className="pointer-events-none absolute -inset-3 z-20 flex items-start justify-center rounded-[1.25rem] border-2 border-dashed border-primary bg-primary-50/80 pt-24"
                >
                    <p className="rounded-full bg-surface px-4 py-2 font-medium text-ink shadow-soft">
                        Drop to add {extraAccept ? 'PDFs or an image' : 'PDFs'}
                    </p>
                </div>
            )}

            <div className="grid items-start gap-8 min-[54rem]:grid-cols-[minmax(0,1fr)_20rem]">
                <div className="tool-stage min-w-0 space-y-6">
                    <OverlayPreview files={items} prepare={prepare} pagesFor={pagesFor} offsetFor={offsetFor} />
                    <section aria-label="PDFs" className="space-y-3">
                        <BatchList
                            items={items}
                            renderDone={renderDone}
                            onRemove={removeFile}
                            onRetry={restart}
                            onCancel={cancelOne}
                        />
                        <AddFiles dropzone={adder} label="Add more PDFs" drive={{ onFiles: add }} disabled={isBusy} />
                        {rejectedAlert}
                        {encrypted && (
                            <p role="alert" className="text-ink">
                                A password-protected PDF can&rsquo;t be changed here. Remove the password with{' '}
                                <Link href="/tools/protect-unlock-pdf" className="link-action inline">
                                    Protect / Unlock PDF
                                </Link>
                                , then add the unlocked copy.
                            </p>
                        )}
                    </section>
                </div>

                <div className="tool-side space-y-5">
                    <section aria-labelledby="overlay-settings" className="space-y-5">
                        <h2 id="overlay-settings" className="text-xl font-semibold text-ink">
                            {settingsTitle}
                        </h2>
                        {settings}
                        {problem && (
                            <p role="alert" className="font-medium text-error-600">
                                {problem}
                            </p>
                        )}
                        {onReset && (
                            <button type="button" className="link-action" onClick={onReset}>
                                Reset to defaults
                            </button>
                        )}
                    </section>

                    <section aria-label="Download" className="tool-action space-y-3">
                        <p className="text-gray-700" aria-live="polite">
                            {problem
                                ? 'Finish the settings above to get your files.'
                                : working > 0
                                  ? `Applying your settings to ${working} ${working === 1 ? 'file' : 'files'}…`
                                  : `${finished.length} of ${items.length} ${items.length === 1 ? 'file' : 'files'} ready`}
                        </p>
                        <button
                            type="button"
                            className="btn-primary min-h-12 w-full"
                            disabled={finished.length === 0 || prepare === null}
                            onClick={() => downloadAll(finished, zipName)}
                        >
                            <DownloadSimple className="size-5" weight="bold" aria-hidden />
                            {finished.length > 1 ? 'Download all (ZIP)' : 'Download PDF'}
                        </button>
                        {isBusy && (
                            <button type="button" className="btn-secondary w-full" onClick={cancelAll}>
                                Cancel
                            </button>
                        )}
                    </section>
                </div>
            </div>
        </div>
    );
}
