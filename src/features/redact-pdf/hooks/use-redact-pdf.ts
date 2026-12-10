'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { EncryptedPDFError, PDFDocument } from 'pdf-lib';
import type { Worker } from 'tesseract.js';
import { saveAs } from 'file-saver';
import { getPdfjs } from '@/lib/pdf-worker';
import { useLeaveGuard } from '@/lib/leave-guard';
import {
    commit,
    createHistory,
    redo as redoStep,
    undo as undoStep,
    type History,
} from '@/features/edit-pdf/lib/history';
import { useDownloaded } from '@/lib/downloads/use-downloads';
import { createOcrWorker } from '@/features/pdf-to-word/utils/ocr';
import { apply, boundsOf, coverage, viewSize, viewTransform, type Rect } from '../lib/geometry';
import { matchPreset, matchTerm, type PresetId, type TextMatch } from '../lib/patterns';
import { buildLines, linesFromWords, locate, wordsUnder, type Measure, type TextLine } from '../lib/text-index';
import { lacksText, readWords } from '../lib/ocr';
import { loadEngine, redactInWorker } from '../lib/engine';
import { verifyOutput } from '../lib/verify';
import type { BoxColor, ExportState, LoadedPdf, Method, Quality, RedactBox } from '../types';

export const PASSWORD_MESSAGE =
    'This PDF is password protected. Remove the password with Protect / Unlock PDF, then open the copy here.';
const DAMAGED_MESSAGE =
    'This file could not be read as a PDF. It may be damaged: open it in another app, save a new copy and try that.';

const newId = () => crypto.randomUUID();

export const redactedName = (name: string) => `${name.replace(/\.pdf$/i, '')}-redacted.pdf`;

function describeLoadError(error: unknown) {
    const encrypted =
        error instanceof EncryptedPDFError || (error instanceof Error && error.name === 'PasswordException');
    return encrypted ? PASSWORD_MESSAGE : DAMAGED_MESSAGE;
}

/** Character widths from the browser's fonts, closer than equal widths for proportional text. */
function canvasMeasure(): Measure {
    const context = document.createElement('canvas').getContext('2d');
    if (!context) return (text) => text.length;
    return (text, family = 'sans-serif') => {
        context.font = `100px ${family}`;
        return context.measureText(text).width;
    };
}

export interface SearchQuery {
    terms: string[];
    presets: PresetId[];
    wholeWord: boolean;
}

export interface OcrState {
    status: 'idle' | 'running' | 'done';
    done: number;
    total: number;
}

export function useRedactPdf() {
    const [doc, setDoc] = useState<LoadedPdf | null>(null);
    const [loading, setLoading] = useState(false);
    const [loadError, setLoadError] = useState<string | null>(null);
    const [pageIndex, setPageIndex] = useState(0);
    const [history, setHistory] = useState<History<RedactBox[]>>(() => createHistory([]));
    const [candidates, setCandidates] = useState<RedactBox[]>([]);
    const [selectedId, setSelectedId] = useState<string | null>(null);
    const [scannedPages, setScannedPages] = useState<number[]>([]);
    const [ocr, setOcr] = useState<OcrState>({ status: 'idle', done: 0, total: 0 });
    const [exportState, setExportState] = useState<ExportState>({ status: 'idle' });

    const linesCache = useRef(new Map<number, TextLine[]>());
    const ocrPages = useRef(new Set<number>());
    const abortRef = useRef<AbortController | null>(null);
    const measureRef = useRef<Measure | null>(null);
    const docRef = useRef<LoadedPdf | null>(null);

    const boxes = history.present;
    const busy = exportState.status === 'running' || ocr.status === 'running';

    // A downloaded engine starts while the person marks the file. Nothing is fetched here.
    const engineSaved = useDownloaded('mupdf');
    useEffect(() => {
        if (doc && engineSaved) loadEngine();
    }, [doc, engineSaved]);
    const cancel = useCallback(() => abortRef.current?.abort(), []);
    useLeaveGuard(busy, cancel);

    useEffect(() => {
        docRef.current = doc;
        if (!doc) return;
        return () => {
            void doc.pdf.destroy();
        };
    }, [doc]);

    const resetWork = useCallback(() => {
        abortRef.current?.abort();
        linesCache.current.clear();
        ocrPages.current.clear();
        setHistory(createHistory([]));
        setCandidates([]);
        setSelectedId(null);
        setPageIndex(0);
        setScannedPages([]);
        setOcr({ status: 'idle', done: 0, total: 0 });
        setExportState({ status: 'idle' });
    }, []);

    const open = useCallback(
        async (file: File) => {
            setLoading(true);
            setLoadError(null);
            const bytes = new Uint8Array(await file.arrayBuffer());
            const pdfjs = await getPdfjs();
            const task = pdfjs.getDocument({ data: bytes.slice() });
            try {
                const pdf = await task.promise;
                if (pdf.numPages === 0) throw new Error('The PDF has no pages.');
                // pdf-lib builds the result, so it has to be able to read the file too.
                await PDFDocument.load(bytes, { updateMetadata: false });
                const pages = [];
                for (let number = 1; number <= pdf.numPages; number++) {
                    const page = await pdf.getPage(number);
                    pages.push({ view: [...page.view], rotate: page.rotate, ...viewSize(page.view, page.rotate) });
                }
                const layers = await pdf.getOptionalContentConfig();
                for (const [id] of layers) layers.setVisibility(id, true);
                resetWork();
                setDoc({ name: file.name, bytes, pdf, pages, layers });
                // Pages with no text are found in the background; only they can use OCR.
                void (async () => {
                    const scanned: number[] = [];
                    for (let number = 1; number <= pdf.numPages; number++) {
                        if (await lacksText(await pdf.getPage(number))) scanned.push(number - 1);
                    }
                    if (docRef.current?.pdf === pdf) setScannedPages(scanned);
                })().catch(() => undefined);
            } catch (error) {
                await task.destroy();
                setLoadError(describeLoadError(error));
            } finally {
                setLoading(false);
            }
        },
        [resetWork],
    );

    const close = useCallback(() => {
        resetWork();
        setDoc(null);
        setLoadError(null);
    }, [resetWork]);

    const linesOf = useCallback(
        async (index: number): Promise<TextLine[]> => {
            const cached = linesCache.current.get(index);
            if (cached || !doc) return cached ?? [];
            const page = await doc.pdf.getPage(index + 1);
            const content = await page.getTextContent();
            const items = content.items.flatMap((item) =>
                'str' in item ? [{ ...item, fontFamily: content.styles[item.fontName]?.fontFamily }] : [],
            );
            measureRef.current ??= canvasMeasure();
            const transform = viewTransform(page.view, page.rotate);
            const lines = buildLines(items, transform, measureRef.current);
            // Comments and form fields are burned into the page on export, so their text is searchable too.
            for (const note of await page.getAnnotations()) {
                const text = String(note.contentsObj?.str || note.fieldValue || '').trim();
                if (!text || !['FreeText', 'Widget'].includes(note.subtype)) continue;
                const [x0, y0, x1, y1] = note.rect;
                const rect = boundsOf([apply(transform, x0, y0), apply(transform, x1, y1)]);
                lines.push({ text, rects: Array.from(text, () => rect) });
            }
            linesCache.current.set(index, lines);
            return lines;
        },
        [doc],
    );

    const change = useCallback((next: RedactBox[], key?: string) => {
        setHistory((h) => commit(h, next, key));
        setExportState((s) => (s.status === 'done' || s.status === 'error' ? { status: 'idle' } : s));
    }, []);

    const addBox = useCallback(
        (page: number, rect: Rect) => {
            const box = { ...rect, id: newId(), page };
            change([...boxes, box]);
            setSelectedId(box.id);
            return box;
        },
        [boxes, change],
    );

    const updateBox = useCallback(
        (id: string, rect: Rect, key?: string) =>
            change(
                boxes.map((box) => (box.id === id ? { ...box, ...rect } : box)),
                key,
            ),
        [boxes, change],
    );

    const removeBox = useCallback(
        (id: string) => {
            change(boxes.filter((box) => box.id !== id));
            setSelectedId((current) => (current === id ? null : current));
        },
        [boxes, change],
    );

    const clearBoxes = useCallback(() => {
        change([]);
        setSelectedId(null);
    }, [change]);

    const undo = useCallback(() => setHistory(undoStep), []);
    const redo = useCallback(() => setHistory(redoStep), []);

    /** Finds matches on every page; they wait as candidates until accepted. Returns how many were new. */
    const search = useCallback(
        async ({ terms, presets, wholeWord }: SearchQuery) => {
            if (!doc) return 0;
            const found: RedactBox[] = [];
            const known = [...boxes, ...candidates];
            for (let index = 0; index < doc.pages.length; index++) {
                for (const line of await linesOf(index)) {
                    const matches: TextMatch[] = [
                        ...presets.flatMap((id) => matchPreset(line.text, id)),
                        ...terms.flatMap((term) => matchTerm(line.text, term, wholeWord)),
                    ];
                    for (const hit of locate(line, matches)) {
                        const seen = [...known, ...found].some(
                            (other) => other.page === index && coverage(hit.rect, other) > 0.9,
                        );
                        if (!seen) found.push({ ...hit.rect, id: newId(), page: index, text: hit.text });
                    }
                }
            }
            setCandidates((current) => [...current, ...found]);
            return found.length;
        },
        [doc, boxes, candidates, linesOf],
    );

    const accept = useCallback(
        (ids: string[]) => {
            const chosen = new Set(ids);
            change([...boxes, ...candidates.filter((c) => chosen.has(c.id))]);
            setCandidates((current) => current.filter((c) => !chosen.has(c.id)));
        },
        [boxes, candidates, change],
    );

    const reject = useCallback((ids: string[]) => {
        const chosen = new Set(ids);
        setCandidates((current) => current.filter((c) => !chosen.has(c.id)));
        setSelectedId((current) => (current && chosen.has(current) ? null : current));
    }, []);

    const runOcr = useCallback(
        async (languages: string) => {
            if (!doc || scannedPages.length === 0) return;
            const controller = new AbortController();
            abortRef.current = controller;
            const todo = scannedPages.filter((index) => !ocrPages.current.has(index));
            setOcr({ status: 'running', done: 0, total: todo.length });
            let worker: Worker | null = null;
            try {
                worker = await createOcrWorker(languages);
                for (const [done, index] of todo.entries()) {
                    controller.signal.throwIfAborted();
                    const words = await readWords(await doc.pdf.getPage(index + 1), worker);
                    linesCache.current.set(index, linesFromWords(words));
                    ocrPages.current.add(index);
                    setOcr({ status: 'running', done: done + 1, total: todo.length });
                }
                setOcr({ status: 'done', done: todo.length, total: todo.length });
            } catch (error) {
                setOcr({ status: ocrPages.current.size > 0 ? 'done' : 'idle', done: 0, total: 0 });
                throw error;
            } finally {
                await worker?.terminate();
            }
        },
        [doc, scannedPages],
    );

    const exportPdf = useCallback(
        async (method: Method, quality: Quality, color: BoxColor) => {
            if (!doc || boxes.length === 0) return;
            const controller = new AbortController();
            abortRef.current = controller;
            setExportState({ status: 'running', stage: 'engine' });
            try {
                const terms = new Set<string>();
                const areas = [];
                for (const box of boxes) {
                    const { width, height } = doc.pages[box.page];
                    areas.push({
                        page: box.page,
                        x: box.x / width,
                        y: box.y / height,
                        width: box.width / width,
                        height: box.height / height,
                    });
                    const hidden = box.text ? [box.text] : wordsUnder(await linesOf(box.page), box);
                    hidden.forEach((term) => terms.add(term));
                }
                const outcome = await redactInWorker(
                    doc.bytes,
                    { areas, fill: color, flatten: method === 'flatten', dpi: Number(quality) },
                    controller.signal,
                    () => setExportState({ status: 'running', stage: 'redacting' }),
                );
                setExportState({ status: 'running', stage: 'checking' });
                const verification = await verifyOutput(outcome.bytes, [...terms]);
                controller.signal.throwIfAborted();
                const name = redactedName(doc.name);
                saveAs(new Blob([new Uint8Array(outcome.bytes)], { type: 'application/pdf' }), name);
                setExportState({
                    status: 'done',
                    result: {
                        name,
                        bytes: outcome.bytes,
                        inputSize: doc.bytes.length,
                        redacted: outcome.redacted.map((i) => i + 1),
                        flattened: outcome.flattened.map((i) => i + 1),
                        removed: outcome.removed,
                        verification,
                        ocrPages: [...ocrPages.current].map((i) => i + 1),
                    },
                });
            } catch (error) {
                if (controller.signal.aborted) {
                    setExportState({ status: 'idle' });
                    throw error;
                }
                console.error(error);
                setExportState({
                    status: 'error',
                    message:
                        'The redacted file could not be built. Check your connection and try again, or reload the page. Large pages may need the Remove text method.',
                });
            }
        },
        [doc, boxes, linesOf],
    );

    const downloadAgain = useCallback(() => {
        if (exportState.status !== 'done') return;
        const { bytes, name } = exportState.result;
        saveAs(new Blob([new Uint8Array(bytes)], { type: 'application/pdf' }), name);
    }, [exportState]);

    return {
        doc,
        loading,
        loadError,
        open,
        close,
        pageIndex,
        setPageIndex,
        boxes,
        candidates,
        selectedId,
        setSelectedId,
        addBox,
        updateBox,
        removeBox,
        clearBoxes,
        undo,
        redo,
        canUndo: history.past.length > 0,
        canRedo: history.future.length > 0,
        search,
        accept,
        reject,
        scannedPages,
        engineSaved,
        ocr,
        runOcr,
        exportState,
        exportPdf,
        downloadAgain,
        cancel,
        busy,
    };
}

export type RedactPdfApi = ReturnType<typeof useRedactPdf>;
