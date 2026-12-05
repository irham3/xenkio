import { useCallback, useEffect, useMemo, useState } from 'react';
import { toast } from 'sonner';
import { v4 as uuidv4 } from 'uuid';
import { boxAt, downloadPdf, keepOnPage, usePdfFile, type PageInfo } from '@/features/sign-pdf/placement';
import { imageFileToSignature } from '@/features/sign-pdf/lib/signature-image';
import { useLeaveGuard } from '@/lib/leave-guard';
import { SHAPE_PRESETS, type EditItem, type ShapePreset, type TextItem, type TextRun } from '../types';
import { exportEdited } from '../lib/export';
import { MAX_SIZE, MIN_SIZE, measureText, BASELINE } from '../lib/text';
import { extractRuns, runArea } from '../lib/runs';
import { extractImageRuns } from '../lib/image-text';
import { sampleColors } from '../lib/sample';

const DEFAULT_TEXT = 'Text';
const DEFAULT_SIZE = 14;
const IMAGE_WIDTH = 160;
const PLAIN = { family: 'sans', bold: false, italic: false } as const;

const clamp = (value: number, min: number, max: number) => Math.min(Math.max(value, min), max);

export function useEditPdf() {
    const { pdf, error, isLoading, load, close } = usePdfFile();
    const [items, setItems] = useState<EditItem[]>([]);
    const [selectedId, setSelectedId] = useState<string | null>(null);
    const [order, setOrder] = useState<number[]>([]);
    const [pageIndex, setPageIndex] = useState(0);
    const [isSaving, setIsSaving] = useState(false);
    const [textMode, setTextMode] = useState(false);
    const [runs, setRuns] = useState<Record<number, TextRun[]>>({});
    const [isScanning, setIsScanning] = useState(false);
    const [scanned, setScanned] = useState<number[]>([]);
    useLeaveGuard(isSaving || isScanning);

    // Text is read once per page, the first time the page is open in text mode.
    useEffect(() => {
        if (!pdf || !textMode || runs[pageIndex]) return;
        let cancelled = false;
        pdf.doc
            .getPage(pageIndex + 1)
            .then((page) => extractRuns(page, pageIndex))
            .then((found) => {
                if (!cancelled) setRuns((all) => ({ ...all, [pageIndex]: found }));
            })
            .catch((cause: unknown) => {
                console.error(cause);
                if (!cancelled) toast.error('The text on this page could not be read.');
            });
        return () => {
            cancelled = true;
        };
    }, [pdf, textMode, pageIndex, runs]);

    const clear = useCallback(() => {
        setRuns({});
        setScanned([]);
        setTextMode(false);
        setItems([]);
        setSelectedId(null);
        setOrder([]);
        setPageIndex(0);
    }, []);

    const openFile = useCallback((file: File) => load(file, clear), [load, clear]);
    // An empty order means the pages are untouched.
    const pageOrder = useMemo(
        () => (pdf && order.length > 0 ? order : (pdf?.pages.map((_, i) => i) ?? [])),
        [pdf, order],
    );

    const reset = useCallback(() => {
        clear();
        close();
    }, [clear, close]);

    const add = useCallback((item: EditItem) => {
        setItems((all) => [...all, item]);
        setSelectedId(item.id);
    }, []);

    /** A box in the middle of the current page, nudged so new ones do not stack exactly. */
    const centre = useCallback(
        (page: PageInfo, size: { width: number; height: number }) => {
            const offset = items.filter((i) => i.pageIndex === pageIndex).length * 14;
            return boxAt(page, size, page.width / 2 + offset, page.height / 2 + offset);
        },
        [pageIndex, items],
    );

    const addText = useCallback(() => {
        if (!pdf) return;
        add({
            id: uuidv4(),
            kind: 'text',
            pageIndex,
            text: DEFAULT_TEXT,
            size: DEFAULT_SIZE,
            color: '#000000',
            ...PLAIN,
            box: centre(pdf.pages[pageIndex], measureText(DEFAULT_TEXT, DEFAULT_SIZE, PLAIN)),
        });
    }, [pdf, pageIndex, add, centre]);

    const addShape = useCallback(
        (preset: ShapePreset) => {
            if (!pdf) return;
            const { fill, multiply, width, height } = SHAPE_PRESETS[preset];
            add({
                id: uuidv4(),
                kind: 'shape',
                pageIndex,
                fill,
                multiply,
                box: centre(pdf.pages[pageIndex], { width, height }),
            });
        },
        [pdf, pageIndex, add, centre],
    );

    const addImage = useCallback(
        async (file: File) => {
            if (!pdf) return;
            try {
                const image = await imageFileToSignature(file, false);
                if (!image) return void toast.error('Nothing visible is in this image.');
                const aspect = image.imageWidth / image.imageHeight;
                add({
                    id: uuidv4(),
                    kind: 'image',
                    pageIndex,
                    ...image,
                    box: centre(pdf.pages[pageIndex], { width: IMAGE_WIDTH, height: IMAGE_WIDTH / aspect }),
                });
            } catch (cause) {
                console.error(cause);
                toast.error('This image could not be read.');
            }
        },
        [pdf, pageIndex, add, centre],
    );

    const updateItem = useCallback((id: string, patch: Partial<EditItem>) => {
        setItems((all) => all.map((item) => (item.id === id ? ({ ...item, ...patch } as EditItem) : item)));
    }, []);

    /** Changing the text or size re-measures the box, keeping its top-left corner on the page. */
    const updateText = useCallback(
        (item: TextItem, patch: Partial<Pick<TextItem, 'text' | 'size' | 'color' | 'family' | 'bold' | 'italic'>>) => {
            if (!pdf) return;
            const next = { ...item, ...patch, size: clamp(patch.size ?? item.size, MIN_SIZE, MAX_SIZE) };
            const { width, height } = measureText(next.text, next.size, next);
            updateItem(item.id, {
                ...next,
                box: keepOnPage(pdf.pages[item.pageIndex], { ...item.box, width, height }),
            });
        },
        [pdf, updateItem],
    );

    /** Reads the current page as a picture to find text that is part of an image. */
    const scanImages = useCallback(
        async (languages: string) => {
            if (!pdf || !runs[pageIndex]) return;
            setIsScanning(true);
            try {
                const page = await pdf.doc.getPage(pageIndex + 1);
                const found = await extractImageRuns(page, pageIndex, languages, runs[pageIndex]);
                setRuns((all) => ({ ...all, [pageIndex]: [...(all[pageIndex] ?? []), ...found] }));
                setScanned((done) => [...done, pageIndex]);
                if (found.length === 0) toast.info('No more text was found on this page.');
            } catch (cause) {
                console.error(cause);
                toast.error('Could not read text from the page. Check your connection and try again.');
            } finally {
                setIsScanning(false);
            }
        },
        [pdf, pageIndex, runs],
    );

    /** Hides a line of the page and puts the same text in its place, ready to change. */
    const editRun = useCallback(
        (run: TextRun) => {
            if (!pdf) return;
            const page = pdf.pages[pageIndex];
            const area = runArea(run);
            const canvas = document.querySelector<HTMLCanvasElement>(`canvas[aria-label="Page ${pageIndex + 1}"]`);
            const { background, ink } = canvas
                ? sampleColors(canvas, page, area)
                : { background: '#ffffff', ink: '#000000' };
            const style = { family: run.family, bold: run.bold, italic: run.italic };
            const { width, height } = measureText(run.text, run.size, style);
            add({
                id: uuidv4(),
                kind: 'text',
                pageIndex,
                text: run.text,
                size: run.size,
                color: ink,
                ...style,
                cover: { ...area, fill: background },
                source: run.id,
                box: { x: run.x, y: run.baseline - BASELINE * run.size, width, height, rotation: 0 },
            });
        },
        [pdf, pageIndex, add],
    );

    const removeItem = useCallback((id: string) => {
        setItems((all) => all.filter((item) => item.id !== id));
        setSelectedId((current) => (current === id ? null : current));
    }, []);

    const movePage = useCallback(
        (position: number, delta: -1 | 1) => {
            const target = position + delta;
            if (target < 0 || target >= pageOrder.length) return;
            const next = [...pageOrder];
            [next[position], next[target]] = [next[target], next[position]];
            setOrder(next);
        },
        [pageOrder],
    );

    const removePage = useCallback(
        (source: number) => {
            if (pageOrder.length <= 1) return;
            const position = pageOrder.indexOf(source);
            const next = pageOrder.filter((index) => index !== source);
            setOrder(next);
            setSelectedId(null);
            if (source === pageIndex) setPageIndex(next[Math.min(position, next.length - 1)]);
        },
        [pageOrder, pageIndex],
    );

    const download = useCallback(async () => {
        if (!pdf) return;
        setIsSaving(true);
        try {
            downloadPdf(await exportEdited(pdf, items, pageOrder), `edited_${pdf.file.name}`);
        } catch (cause) {
            console.error(cause);
            toast.error('Failed to save the PDF.');
        } finally {
            setIsSaving(false);
        }
    }, [pdf, items, pageOrder]);

    return {
        pdf,
        error,
        isLoading,
        isSaving,
        items,
        selectedId,
        pageOrder,
        pageIndex,
        textMode,
        runs: runs[pageIndex],
        isScanning,
        scanned: scanned.includes(pageIndex),
        scanImages,
        setTextMode,
        editRun,
        openFile,
        reset,
        addText,
        addShape,
        addImage,
        updateItem,
        updateText,
        removeItem,
        movePage,
        removePage,
        selectItem: setSelectedId,
        setPageIndex,
        download,
    };
}
