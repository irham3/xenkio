'use client';

import { useId, useRef, useState } from 'react';
import { DownloadSimple } from '@phosphor-icons/react/dist/ssr';
import { AddFiles, StartSheet } from '@/components/tools/start-sheet';
import { DownloadRows } from '@/components/tools/download-rows';
import { ErrorSlip } from '@/components/tools/spread';
import { FirstPage } from '@/components/tools/first-page';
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
import { SearchableScene } from './searchable-scene';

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

    const dropzone = useDropzone({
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

    const settings = (
        <div className="space-y-3">
            <label htmlFor={languageId} className="block text-xl font-semibold text-ink">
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
                className="field min-h-11 w-full"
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
    );

    if (!file) {
        return (
            <div className="w-full space-y-6">
                <StartSheet
                    dropzone={dropzone}
                    title="Drop a scanned PDF here"
                    hint="Adds a text layer, so you can search and copy. Read on this device"
                    action="Choose a PDF"
                    inputLabel="Choose a scanned PDF"
                    onFiles={([next]) => next && open(next)}
                    scene={<SearchableScene />}
                />
                {settings}
            </div>
        );
    }

    return (
        <div className="grid items-start gap-8 min-[54rem]:grid-cols-[minmax(0,1fr)_20rem]">
            <div className="tool-stage min-w-0 space-y-4">
                <FirstPage file={file} className="mx-auto" />
                <p className="text-center break-all text-ink">{file.name}</p>
            </div>

            <div className="tool-side space-y-5">
                {settings}

                <button
                    type="button"
                    className={cn(state.status === 'done' ? 'btn-secondary' : 'btn-primary', 'min-h-12 w-full')}
                    disabled={!ready || running}
                    onClick={() => void start(file)}
                >
                    Make searchable
                </button>

                {state.status === 'running' && (
                    <div className="space-y-2" role="status">
                        <Progress value={state.total ? (state.done / state.total) * 100 : 0} />
                        <p className="text-gray-600">
                            {state.total ? `Reading page ${state.done + 1} of ${state.total}…` : 'Starting…'}
                        </p>
                        <button type="button" className="btn-secondary" onClick={() => controller.current?.abort()}>
                            Cancel
                        </button>
                    </div>
                )}

                {state.status === 'error' && <ErrorSlip>{state.message}</ErrorSlip>}

                {state.status === 'done' && (
                    <div className="space-y-3">
                        <p role="status" className="text-ink">
                            {summary(state.result)}
                        </p>
                        {state.result.read > 0 && (
                            <button
                                type="button"
                                className="btn-primary min-h-12 w-full"
                                onClick={() =>
                                    downloadBlob(
                                        pdfBlob(state.result.bytes),
                                        `${file.name.replace(/\.pdf$/i, '')}-searchable.pdf`,
                                    )
                                }
                            >
                                <DownloadSimple className="size-4" weight="bold" aria-hidden="true" />
                                Download PDF
                            </button>
                        )}
                    </div>
                )}

                <div className="border-t border-dashed border-gray-300 pt-4">
                    <AddFiles dropzone={dropzone} label="Choose another PDF" disabled={running} />
                </div>
            </div>
        </div>
    );
}
