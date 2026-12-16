'use client';

import { useId, useRef, useState } from 'react';
import { DownloadSimple, UploadSimple } from '@phosphor-icons/react/dist/ssr';
import { DriveLinkImport } from '@/components/shared';
import { DownloadRows } from '@/components/tools/download-rows';
import { Button } from '@/components/ui/button';
import { Progress } from '@/components/ui/progress';
import { describeLoadError, downloadBlob, pdfBlob } from '@/features/merge-pdf/lib/pdf-utils';
import { OCR_LANGUAGES } from '@/features/pdf-to-word/utils/ocr-languages';
import { ocrDownloadId } from '@/lib/downloads';
import { formatDownloadSize } from '@/lib/downloads/format';
import { useDownloads } from '@/lib/downloads/use-downloads';
import { useDropzone } from '@/lib/file-drop';
import { useLeaveGuard } from '@/lib/leave-guard';
import { cn } from '@/lib/utils';
import { addTextLayer, type SearchableResult } from '../lib/add-text-layer';

const LANGUAGE_IDS = OCR_LANGUAGES.map((language) => ocrDownloadId(language.value));

type State =
    | { status: 'idle' }
    | { status: 'running'; done: number; total: number }
    | { status: 'done'; result: SearchableResult }
    | { status: 'error'; message: string };

const pages = (count: number) => `${count} ${count === 1 ? 'page' : 'pages'}`;

function summary({ read, skipped, empty }: SearchableResult): string {
    const parts = [read > 0 ? `Added searchable text to ${pages(read)}.` : 'No text was added.'];
    if (skipped > 0)
        parts.push(`Left as ${skipped === 1 ? 'it is' : 'they are'}: ${pages(skipped)} with text already.`);
    if (empty > 0) parts.push(`No text was found on ${pages(empty)}.`);
    return parts.join(' ');
}

export function SearchablePdf() {
    const [file, setFile] = useState<File | null>(null);
    const [language, setLanguage] = useState(OCR_LANGUAGES[0].value);
    const [state, setState] = useState<State>({ status: 'idle' });
    const controller = useRef<AbortController | null>(null);
    const languageId = useId();
    const { items } = useDownloads(LANGUAGE_IDS);
    const ready = items[ocrDownloadId(language)]?.status === 'saved';
    const running = state.status === 'running';

    useLeaveGuard(running, () => controller.current?.abort());

    const open = (next: File) => {
        setFile(next);
        setState({ status: 'idle' });
    };

    const { getRootProps, getInputProps, isDragActive } = useDropzone({
        onDrop: (files: File[]) => files[0] && open(files[0]),
        accept: { 'application/pdf': ['.pdf'] },
        multiple: false,
        disabled: running,
    });

    const start = async (source: File) => {
        const run = new AbortController();
        controller.current = run;
        setState({ status: 'running', done: 0, total: 0 });
        try {
            const result = await addTextLayer(await source.arrayBuffer(), language, run.signal, (done, total) =>
                setState({ status: 'running', done, total }),
            );
            run.signal.throwIfAborted();
            setState({ status: 'done', result });
        } catch (error) {
            if (run.signal.aborted) return setState({ status: 'idle' });
            console.error(error);
            setState({
                status: 'error',
                message: `Could not read ${source.name}: ${describeLoadError(error)}.`,
            });
        }
    };

    return (
        <div className="w-full space-y-5">
            <div
                {...getRootProps()}
                className={cn(
                    'dropzone cursor-pointer text-center',
                    file ? 'p-6' : 'p-8 sm:p-16',
                    isDragActive && 'border-primary bg-primary-50',
                )}
            >
                <input {...getInputProps()} aria-label="Choose a scanned PDF" />
                {!file && <UploadSimple className="mx-auto mb-3 size-8 text-brand" weight="bold" />}
                <p className="text-base font-semibold break-all text-gray-700">
                    {file ? `${file.name} · open another` : 'Drop a scanned PDF or click to choose'}
                </p>
                <p className="text-sm text-gray-600">The file is read on this device and never uploaded.</p>
                {!running && <DriveLinkImport onFile={open} />}
            </div>

            <div className="panel space-y-3 p-4 sm:p-5">
                <label htmlFor={languageId} className="block text-sm font-semibold text-ink">
                    Language of the scan
                </label>
                <select
                    id={languageId}
                    value={language}
                    disabled={running}
                    onChange={(event) => {
                        setLanguage(event.target.value);
                        setState({ status: 'idle' });
                    }}
                    className="field min-h-11 w-full text-sm"
                >
                    {OCR_LANGUAGES.map((option) => {
                        const size = items[ocrDownloadId(option.value)]?.size;
                        return (
                            <option key={option.value} value={option.value}>
                                {size ? `${option.label} (${formatDownloadSize(size)})` : option.label}
                            </option>
                        );
                    })}
                </select>
                <DownloadRows ids={[ocrDownloadId(language)]} compact />
            </div>

            <div className="flex flex-wrap items-center gap-3">
                <Button
                    type="button"
                    className="min-h-11"
                    disabled={!file || !ready || running}
                    onClick={() => file && void start(file)}
                >
                    Make searchable
                </Button>
                {running && (
                    <Button
                        type="button"
                        variant="outline"
                        className="min-h-11"
                        onClick={() => controller.current?.abort()}
                    >
                        Cancel
                    </Button>
                )}
            </div>

            {state.status === 'running' && (
                <div className="space-y-2" role="status">
                    <Progress value={state.total ? (state.done / state.total) * 100 : 0} />
                    <p className="text-sm text-gray-600">
                        {state.total ? `Reading page ${state.done + 1} of ${state.total}…` : 'Starting…'}
                    </p>
                </div>
            )}

            {state.status === 'error' && (
                <p role="alert" className="panel p-4 text-sm font-medium text-error-600">
                    {state.message}
                </p>
            )}

            {state.status === 'done' && file && (
                <div className="panel flex flex-wrap items-center justify-between gap-3 p-4 sm:p-5">
                    <p role="status" className="text-sm text-ink">
                        {summary(state.result)}
                    </p>
                    {state.result.read > 0 && (
                        <Button
                            type="button"
                            className="min-h-11"
                            onClick={() =>
                                downloadBlob(
                                    pdfBlob(state.result.bytes),
                                    `${file.name.replace(/\.pdf$/i, '')}-searchable.pdf`,
                                )
                            }
                        >
                            <DownloadSimple className="mr-2 size-4" weight="bold" />
                            Download PDF
                        </Button>
                    )}
                </div>
            )}
        </div>
    );
}
