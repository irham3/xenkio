'use client';

import { useEffect, useState, type ReactNode } from 'react';
import { DownloadSimple } from '@phosphor-icons/react/dist/ssr';
import { AddFiles, StartSheet } from '@/components/tools/start-sheet';
import { DownloadRows } from '@/components/tools/download-rows';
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

    return (
        <div className="space-y-4">
            {file ? (
                <div className="flex flex-wrap items-center gap-3">
                    <p className="font-semibold break-all text-ink">{file.name}</p>
                    <AddFiles dropzone={dropzone} label="Choose another file" />
                </div>
            ) : (
                <StartSheet
                    dropzone={dropzone}
                    title="Drop a PDF or picture here"
                    hint="Finds emails, phone and card numbers, then paints over them"
                    action="Choose a file"
                    onFiles={([next]) => next && choose(next)}
                    sample={{ label: 'Try a sample contract', files: ['contract'] }}
                    scene={<PiiScene />}
                />
            )}

            {options}

            <div className="flex flex-wrap items-center gap-4 text-sm text-gray-600">
                <label>
                    Language for pictures and scans{' '}
                    <select
                        value={languages}
                        onChange={(event) => {
                            reset();
                            setLanguages(event.target.value);
                        }}
                        className="field ml-1 text-sm"
                    >
                        {OCR_LANGUAGES.map((entry) => (
                            <option key={entry.value} value={entry.value}>
                                {entry.label}
                            </option>
                        ))}
                    </select>
                </label>
                <label className="flex min-h-11 items-center gap-2">
                    <input
                        type="checkbox"
                        checked={ocrEveryPage}
                        onChange={(event) => {
                            reset();
                            setOcrEveryPage(event.target.checked);
                        }}
                    />
                    Also read pictures inside PDF pages
                </label>
            </div>
            <DownloadRows ids={[ocrDownloadId(languages)]} compact />

            {file && (
                <div className="flex flex-wrap gap-3">
                    <button type="button" onClick={find} disabled={busy} className="btn-primary">
                        Find personal data
                    </button>
                    {busy && (
                        <button type="button" onClick={cancel} className="btn-secondary">
                            Stop
                        </button>
                    )}
                </div>
            )}
            {busy && (
                <p role="status" className="text-sm text-gray-600">
                    {status}
                </p>
            )}
            {error && (
                <p role="alert" className="text-sm text-error-600">
                    {error}
                </p>
            )}

            {opened && currentResults && (
                <div className="space-y-4">
                    <FindingList items={findings} onChange={toggle} />
                    {opened.sheets.length > 1 && (
                        <label className="block text-sm text-gray-600">
                            Show page{' '}
                            <select
                                value={page}
                                onChange={(event) => setPage(Number(event.target.value))}
                                className="field ml-1 text-sm"
                            >
                                {opened.sheets.map((_, index) => (
                                    <option key={index} value={index}>
                                        {index + 1} of {opened.sheets.length}
                                    </option>
                                ))}
                            </select>
                        </label>
                    )}
                    <PagePreview
                        sheet={opened.sheets[page]}
                        findings={findings.filter((finding) => finding.page === page)}
                        onToggle={(id) => toggle([id])}
                    />
                    <button type="button" onClick={download} disabled={busy} className="btn-primary">
                        <DownloadSimple weight="bold" /> Download redacted {opened.isPdf ? 'PDF' : 'picture'}
                    </button>
                </div>
            )}
        </div>
    );
}
