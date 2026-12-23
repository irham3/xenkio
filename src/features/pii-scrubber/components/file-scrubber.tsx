'use client';

import { useEffect, useState, type ReactNode } from 'react';
import { DownloadSimple } from '@phosphor-icons/react/dist/ssr';
import { AddFiles, StartSheet } from '@/components/tools/start-sheet';
import { DownloadRows } from '@/components/tools/download-rows';
import { ErrorSlip } from '@/components/tools/spread';
import { FirstPage, PicturePrint } from '@/components/tools/first-page';
import { cn } from '@/lib/utils';
import { OCR_LANGUAGES } from '@/features/pdf-to-word/utils/ocr-languages';
import { locate } from '@/features/redact-pdf/lib/text-index';
import { coverage } from '@/features/redact-pdf/lib/geometry';
import { save } from '@/lib/batch-download';
import { ocrDownloadId } from '@/lib/downloads/catalog';
import { useDropzone } from '@/lib/file-drop';
import { exportRedacted } from '../lib/burn';
import { spansByLine } from '../lib/detect';
import { findInTexts, type Look } from '../lib/find';
import { openFile, type Opened } from '../lib/sheets';
import { FindingList } from './finding-list';
import { PagePreview } from './page-preview';
import { PiiScene } from './pii-scene';
import type { Finding } from './types';
import { useJob } from './use-job';

async function findInSheets(opened: Opened, look: Look, signal: AbortSignal): Promise<Finding[]> {
    const spans = await findInTexts(
        opened.sheets.map((sheet) => sheet.lines.map((line) => line.text).join('\n')),
        look,
        signal,
    );
    return opened.sheets.flatMap((sheet, page) => {
        const found: Finding[] = [];
        const perLine = spansByLine(
            sheet.lines.map((line) => line.text),
            spans[page],
        );
        sheet.lines.forEach((line, index) => {
            for (const span of perLine[index]) {
                const [hit] = locate(line, [span]);
                // The text layer and OCR can both read the same words.
                if (!hit || found.some((other) => coverage(hit.rect, other.rect) > 0.9)) continue;
                // Character positions are estimates, and OCR boxes hug the glyphs: half a character is added
                // at each side so that no edge of the first or last one shows.
                const side = hit.rect.height * 0.3;
                const edge = hit.rect.height * 0.08;
                const rect = {
                    x: hit.rect.x - side,
                    y: hit.rect.y - edge,
                    width: hit.rect.width + 2 * side,
                    height: hit.rect.height + 2 * edge,
                };
                found.push({
                    id: `${page}-${index}-${span.start}`,
                    kind: span.kind,
                    text: hit.text,
                    on: true,
                    page,
                    rect,
                });
            }
        });
        return found;
    });
}

export function FileScrubber({ look, options }: { look: Look; options: ReactNode }) {
    const [file, setFile] = useState<File | null>(null);
    const [languages, setLanguages] = useState<string>(OCR_LANGUAGES[0].value);
    const [ocrEveryPage, setOcrEveryPage] = useState(false);
    const [opened, setOpened] = useState<Opened | null>(null);
    const [findings, setFindings] = useState<Finding[]>([]);
    const [page, setPage] = useState(0);
    const [status, setStatus] = useState('');
    const { busy, error, run, cancel, currentResults } = useJob(look);

    useEffect(() => () => opened?.close(), [opened]);

    const clear = () => {
        setOpened(null);
        setFindings([]);
        setPage(0);
    };
    const reset = () => {
        cancel();
        clear();
    };
    const choose = (next: File) => {
        reset();
        setFile(next);
    };
    const find = () =>
        run(async (signal) => {
            if (!file) return;
            clear();
            setStatus('Reading the file…');
            const result = await openFile(file, {
                languages,
                ocrEveryPage,
                signal,
                onProgress: (done, total) => setStatus(`Reading page ${done + 1} of ${total}…`),
            });
            try {
                setStatus('Looking for personal data…');
                const next = await findInSheets(result, look, signal);
                signal.throwIfAborted();
                setFindings(next);
                setOpened(result);
            } catch (failure) {
                result.close();
                throw failure;
            }
        });
    const download = () =>
        run(async (signal) => {
            if (!opened) return;
            setStatus('Painting the boxes into the file…');
            const boxes = opened.sheets.map((_, index) =>
                findings.filter((finding) => finding.on && finding.page === index).map((finding) => finding.rect),
            );
            // A fixed name: the original one may hold a person's name.
            const redacted = await exportRedacted(opened, boxes);
            signal.throwIfAborted();
            save(redacted, opened.isPdf ? 'redacted.pdf' : 'redacted.png');
        });
    const toggle = (ids: string[], on?: boolean) =>
        setFindings((all) =>
            all.map((finding) => (ids.includes(finding.id) ? { ...finding, on: on ?? !finding.on } : finding)),
        );

    const dropzone = useDropzone({
        onDrop: ([next]) => next && choose(next),
        accept: { 'application/pdf': ['.pdf'], 'image/*': ['.png', '.jpg', '.jpeg', '.webp', '.bmp'] },
        multiple: false,
    });

    const settings = (
        <div className="space-y-4">
            {options}
            <label className="block space-y-2 font-medium text-ink">
                <span className="block">Language for pictures and scans</span>
                <select
                    value={languages}
                    onChange={(event) => {
                        reset();
                        setLanguages(event.target.value);
                    }}
                    className="field w-full font-normal"
                >
                    {OCR_LANGUAGES.map((entry) => (
                        <option key={entry.value} value={entry.value}>
                            {entry.label}
                        </option>
                    ))}
                </select>
            </label>
            <label className="flex min-h-11 cursor-pointer items-center gap-3 text-ink">
                <input
                    type="checkbox"
                    className="size-[1.125rem] shrink-0 accent-primary"
                    checked={ocrEveryPage}
                    onChange={(event) => {
                        reset();
                        setOcrEveryPage(event.target.checked);
                    }}
                />
                Also read pictures inside PDF pages
            </label>
            <DownloadRows ids={[ocrDownloadId(languages)]} compact />
        </div>
    );

    if (!file) {
        return (
            <div className="space-y-6">
                <StartSheet
                    dropzone={dropzone}
                    title="Drop a PDF or picture here"
                    hint="Finds emails, phone and card numbers, then paints over them"
                    action="Choose a file"
                    onFiles={([next]) => next && choose(next)}
                    sample={{ label: 'Try a sample contract', files: ['contract'] }}
                    scene={<PiiScene />}
                />
                {settings}
            </div>
        );
    }

    const shown = opened && currentResults ? opened : null;

    return (
        <div className="grid items-start gap-8 min-[54rem]:grid-cols-[minmax(0,1fr)_22rem]">
            <div className="tool-stage min-w-0 space-y-4">
                <p className="text-xl font-semibold break-all text-ink">{file.name}</p>
                {shown ? (
                    <PagePreview
                        sheet={shown.sheets[page]}
                        findings={findings.filter((finding) => finding.page === page)}
                        onToggle={(id) => toggle([id])}
                    />
                ) : file.type === 'application/pdf' ? (
                    <FirstPage file={file} className="mx-auto" />
                ) : (
                    <PicturePrint file={file} />
                )}
                {shown && shown.sheets.length > 1 && (
                    <label className="flex flex-wrap items-center gap-3 text-ink">
                        Show page
                        <select
                            value={page}
                            onChange={(event) => setPage(Number(event.target.value))}
                            className="field w-auto"
                        >
                            {shown.sheets.map((_, index) => (
                                <option key={index} value={index}>
                                    {index + 1} of {shown.sheets.length}
                                </option>
                            ))}
                        </select>
                    </label>
                )}
                <AddFiles dropzone={dropzone} label="Choose another file" />
            </div>

            <div className="tool-side min-w-0 space-y-5">
                {shown && (
                    <>
                        <FindingList items={findings} onChange={toggle} />
                        <button
                            type="button"
                            onClick={download}
                            disabled={busy}
                            className="btn-primary min-h-12 w-full"
                        >
                            <DownloadSimple className="size-5" weight="bold" aria-hidden="true" />
                            Download redacted {shown.isPdf ? 'PDF' : 'picture'}
                        </button>
                    </>
                )}

                {settings}

                <div className="flex flex-wrap gap-3">
                    <button
                        type="button"
                        onClick={find}
                        disabled={busy}
                        className={cn(shown ? 'btn-secondary' : 'btn-primary', 'min-h-12 w-full')}
                    >
                        Find personal data
                    </button>
                    {busy && (
                        <button type="button" onClick={cancel} className="btn-secondary">
                            Stop
                        </button>
                    )}
                </div>
                {busy && (
                    <p role="status" className="text-gray-600">
                        {status}
                    </p>
                )}
                {error && <ErrorSlip>{error}</ErrorSlip>}
            </div>
        </div>
    );
}
