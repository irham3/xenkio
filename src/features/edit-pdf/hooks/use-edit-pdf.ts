import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { toast } from 'sonner';
import { v4 as uuidv4 } from 'uuid';
import {
    PdfError,
    boxAt,
    downloadPdf,
    keepOnPage,
    openPdf,
    usePdfFile,
    type LoadedPdf,
    type PageInfo,
    type PlacedBox,
} from '@/features/sign-pdf/placement';
import { imageFileToSignature, type SignatureImage } from '@/features/sign-pdf/lib/signature-image';
import { processPdfSecurity } from '@/features/protect-unlock-pdf/lib/pdf-security';
import { useLeaveGuard } from '@/lib/leave-guard';
import {
    PEN_WIDTHS,
    SHAPE_PRESETS,
    type EditItem,
    type FontFamily,
    type PageRef,
    type ShapePreset,
    type MarkupKind,
    type Crop,
    NOTE_SIZE,
    type FigureKind,
    FIGURES,
    type TextItem,
    type TextRun,
    type TextFormat,
} from '../types';
import { pageInfoOf, rotateItem, rotatedInfo } from '../lib/rotate';
import { exportEdited, hidesContent, isRedaction } from '../lib/export';
import { cropFromDrag, rotateCrop } from '../lib/crop';
import { NO_STAMPS, stampItems, type Stamps } from '../lib/stamps';
import { unsavable } from '../lib/forms';
import { useFind } from './use-find';
import { useForms } from './use-forms';
import { MAX_SIZE, MIN_SIZE, measureText, BASELINE, customFace } from '../lib/text';
import { extractRuns, runArea } from '../lib/runs';
import { extractImageRuns } from '../lib/image-text';
import { OCR_LANGUAGES } from '@/features/pdf-to-word/utils/ocr';
import { ocrDownloadId } from '@/lib/downloads';
import { useDownloaded } from '@/lib/downloads/use-downloads';
import { sampleColors } from '../lib/sample';
import { bounds, cloneItems } from '../lib/clipboard';
import { commit, createHistory, redo, undo, type History } from '../lib/history';

/** Everything undo and redo cover. An empty `pages` means the file's pages are untouched. */
interface Doc {
    items: EditItem[];
    pages: PageRef[];
    /** Extra clockwise degrees per page key. */
    rotations: Record<number, number>;
    /** The part of each page to keep, by page key. */
    crops: Record<number, Crop>;
}

const EMPTY: Doc = { items: [], pages: [], rotations: {}, crops: {} };
const DEFAULT_TEXT = 'Text';
const DEFAULT_SIZE = 14;
const IMAGE_WIDTH = 160;
const PASTE_STEP = 12;
const PLAIN = { family: 'sans', bold: false, italic: false } as const;

/** A font the user added: kept as bytes for the PDF and registered with the browser for the preview. */
export interface CustomFont {
    id: string;
    name: string;
    data: ArrayBuffer;
}

/** A font installed on this computer, from the Local Font Access API (Chromium browsers). */
interface SystemFont {
    fullName: string;
    blob: () => Promise<Blob>;
}

const FONT_FILE = /\.(ttf|otf|woff2?)$/i;

/** The saved file with a password to open it. Everything else stays allowed. */
async function protectBytes(bytes: Uint8Array, password: string) {
    const file = new File([new Uint8Array(bytes)], 'edited.pdf', { type: 'application/pdf' });
    const blob = await processPdfSecurity(file, {
        action: 'protect',
        password,
        ownerPassword: '',
        permissions: { printing: true, modifying: true, copying: true, annotating: true },
    });
    return new Uint8Array(await blob.arrayBuffer());
}

/** Tells the user what went wrong and gives back the null a failed step returns. */
const fail = (message: string): null => {
    toast.error(message);
    return null;
};

export const canListSystemFonts = () => typeof window !== 'undefined' && 'queryLocalFonts' in window;

interface RunState {
    /** The turn the lines were read at; they are read again when it changes. */
    rotation: number;
    list: TextRun[];
    scanned: boolean;
}

const clamp = (value: number, min: number, max: number) => Math.min(Math.max(value, min), max);

export function useEditPdf() {
    const { pdf, error, isLoading, load, close } = usePdfFile();
    const [history, setHistory] = useState<History<Doc>>(() => createHistory(EMPTY));
    const [selection, setSelection] = useState<string[]>([]);
    const [editingId, setEditingId] = useState<string | null>(null);
    const [rawKey, setRawKey] = useState(0);
    const [extras, setExtras] = useState<LoadedPdf[]>([]);
    const extrasRef = useRef<LoadedPdf[]>([]);
    const [isSaving, setIsSaving] = useState(false);
    const [eraseOriginal, setEraseOriginal] = useState(false);
    const [textMode, setTextMode] = useState(true);
    const [runState, setRunState] = useState<Record<number, RunState>>({});
    const [isScanning, setIsScanning] = useState(false);
    const autoScanned = useRef(new Set<number>());
    const [drawMode, setDrawMode] = useState(false);
    const [markup, setMarkup] = useState<MarkupKind | null>(null);
    const [cropMode, setCropMode] = useState(false);
    const [stamps, setStamps] = useState<Stamps>(NO_STAMPS);
    const [password, setPassword] = useState('');
    const [penColor, setPenColor] = useState('#000000');
    const [penWidth, setPenWidth] = useState<number>(PEN_WIDTHS[1].value);
    const [customFonts, setCustomFonts] = useState<CustomFont[]>([]);
    const [systemFonts, setSystemFonts] = useState<SystemFont[]>([]);
    const faces = useRef<FontFace[]>([]);
    const fontIds = useRef(new Map<string, string>());
    const clipboard = useRef<EditItem[]>([]);
    const pastes = useRef(0);
    const [canPaste, setCanPaste] = useState(false);
    useLeaveGuard(isSaving || isScanning);

    const doc = history.present;
    const { items, rotations } = doc;
    const base = useMemo<PageRef[]>(() => pdf?.pages.map((_, i) => ({ key: i, source: 0, index: i })) ?? [], [pdf]);
    const refs = doc.pages.length > 0 ? doc.pages : base;
    const sources = useMemo(() => (pdf ? [pdf, ...extras] : []), [pdf, extras]);
    const pageKey = refs.some((ref) => ref.key === rawKey) ? rawKey : (refs[0]?.key ?? 0);
    const position = refs.findIndex((ref) => ref.key === pageKey);
    const currentRef = refs[position] as PageRef | undefined;

    /** Every page as displayed, with any turns applied, by key. */
    const pages = useMemo(
        () =>
            Object.fromEntries(
                refs.map((ref) => [ref.key, rotatedInfo(pageInfoOf(sources, ref), rotations[ref.key] ?? 0)]),
            ) as Record<number, PageInfo>,
        [refs, sources, rotations],
    );

    const selectedIds = useMemo(
        () => selection.filter((id) => items.some((item) => item.id === id && item.pageIndex === pageKey)),
        [selection, items, pageKey],
    );

    const edit = useCallback((change: (d: Doc) => Doc, key?: string) => {
        setHistory((h) => commit(h, change(h.present), key));
    }, []);

    const nextKey = useCallback(
        (d: Doc) => Math.max(base.length, ...(d.pages.length ? d.pages : base).map((ref) => ref.key + 1)),
        [base],
    );

    // Text is read once per page and turn, the first time the page is open in text mode.
    const turn = rotations[pageKey] ?? 0;
    const current = runState[pageKey]?.rotation === turn ? runState[pageKey] : undefined;
    useEffect(() => {
        if (!currentRef || !(textMode || markup) || current) return;
        const { key } = currentRef;
        const set = (list: TextRun[]) =>
            setRunState((all) => ({ ...all, [key]: { rotation: turn, list, scanned: false } }));
        if (currentRef.blank) return set([]);
        let cancelled = false;
        sources[currentRef.source].doc
            .getPage(currentRef.index + 1)
            .then((page) => extractRuns(page, key, turn))
            .then((found) => {
                if (!cancelled) set(found);
            })
            .catch((cause: unknown) => {
                console.error(cause);
                if (!cancelled) toast.error('The text on this page could not be read.');
            });
        return () => {
            cancelled = true;
        };
    }, [currentRef, sources, textMode, markup, turn, current]);

    const forms = useForms(sources, currentRef, turn);
    const find = useFind({ sources, refs, rotations, goTo: setRawKey });
    const { reset: resetForms } = forms;
    const { reset: resetFind } = find;

    const clear = useCallback(() => {
        extrasRef.current.forEach((extra) => extra.close());
        extrasRef.current = [];
        setExtras([]);
        setRunState({});
        autoScanned.current.clear();
        setTextMode(true);
        setDrawMode(false);
        setMarkup(null);
        setCropMode(false);
        setStamps(NO_STAMPS);
        setPassword('');
        resetForms();
        resetFind();
        setHistory(createHistory(EMPTY));
        setSelection([]);
        setEditingId(null);
        setRawKey(0);
        clipboard.current = [];
        setCanPaste(false);
        faces.current.forEach((face) => document.fonts.delete(face));
        faces.current = [];
        fontIds.current.clear();
        setCustomFonts([]);
    }, [resetForms, resetFind]);
    useEffect(
        () => () => {
            extrasRef.current.forEach((extra) => extra.close());
        },
        [],
    );

    const openFile = useCallback((file: File) => load(file, clear), [load, clear]);
    const reset = useCallback(() => {
        clear();
        close();
    }, [clear, close]);

    // ---- items ----
    const add = useCallback(
        (item: EditItem) => {
            edit((d) => ({ ...d, items: [...d.items, item] }));
            setSelection([item.id]);
        },
        [edit],
    );

    /** A box in the middle of the current page, nudged so new ones do not stack exactly. */
    const centre = useCallback(
        (size: { width: number; height: number }, at?: { x: number; y: number }) => {
            const page = pages[pageKey];
            const offset = at ? 0 : items.filter((i) => i.pageIndex === pageKey).length * 14;
            return boxAt(page, size, (at?.x ?? page.width / 2) + offset, (at?.y ?? page.height / 2) + offset);
        },
        [pages, pageKey, items],
    );

    const addText = useCallback(
        (at?: { x: number; y: number }) => {
            if (!pdf) return;
            const id = uuidv4();
            add({
                id,
                kind: 'text',
                pageIndex: pageKey,
                text: DEFAULT_TEXT,
                size: DEFAULT_SIZE,
                color: '#000000',
                ...PLAIN,
                box: centre(measureText(DEFAULT_TEXT, DEFAULT_SIZE, PLAIN), at),
            });
            setEditingId(id);
        },
        [pdf, pageKey, add, centre],
    );

    const addShape = useCallback(
        (preset: ShapePreset) => {
            if (!pdf) return;
            const { fill, multiply, width, height } = SHAPE_PRESETS[preset];
            add({ id: uuidv4(), kind: 'shape', pageIndex: pageKey, fill, multiply, box: centre({ width, height }) });
        },
        [pdf, pageKey, add, centre],
    );

    const addFigure = useCallback(
        (figure: FigureKind) => {
            if (!pdf) return;
            const { width, height } = FIGURES[figure];
            add({
                id: uuidv4(),
                kind: 'figure',
                pageIndex: pageKey,
                figure,
                color: '#dc2626',
                width: 3,
                box: centre({ width, height }),
            });
        },
        [pdf, pageKey, add, centre],
    );

    const addNote = useCallback(() => {
        if (!pdf) return;
        add({
            id: uuidv4(),
            kind: 'note',
            pageIndex: pageKey,
            text: '',
            box: centre({ width: NOTE_SIZE, height: NOTE_SIZE }),
        });
    }, [pdf, pageKey, add, centre]);

    /** Marks a whole line of the page: a highlight, an underline or a strikethrough. */
    const markRun = useCallback(
        (run: TextRun) => {
            if (!markup) return;
            const base = { id: uuidv4(), pageIndex: pageKey, box: { ...runArea(run), rotation: 0 } };
            if (markup === 'highlight') add({ ...base, kind: 'shape', fill: '#fde047', multiply: true });
            else add({ ...base, kind: 'figure', figure: markup, color: '#dc2626', width: 1.5 });
        },
        [markup, pageKey, add],
    );

    /** A black box that removes what is under it from the saved file. */
    const addRedaction = useCallback(() => {
        if (!pdf) return;
        add({
            id: uuidv4(),
            kind: 'shape',
            pageIndex: pageKey,
            fill: '#000000',
            multiply: false,
            redact: true,
            box: centre({ width: 140, height: 24 }),
        });
    }, [pdf, pageKey, add, centre]);

    /** Redacts every search hit at once. */
    const redactMatches = useCallback(() => {
        const found = find.matches;
        if (found.length === 0) return;
        const boxes: EditItem[] = found.map((m) => ({
            id: uuidv4(),
            kind: 'shape',
            pageIndex: m.pageKey,
            fill: '#000000',
            multiply: false,
            redact: true,
            box: { x: m.x - 1, y: m.y, width: m.width + 2, height: m.height, rotation: 0 },
        }));
        edit((d) => ({ ...d, items: [...d.items, ...boxes] }));
        toast.success(`Redacted ${boxes.length} match${boxes.length === 1 ? '' : 'es'}.`);
    }, [find.matches, edit]);

    const setCrop = useCallback(
        (key: number, crop: Crop | null) =>
            edit((d) => {
                const rest = Object.fromEntries(Object.entries(d.crops).filter(([k]) => Number(k) !== key));
                return { ...d, crops: crop ? { ...rest, [key]: crop } : rest };
            }),
        [edit],
    );

    /** Crops the page on screen to the rectangle between two corners. */
    const cropTo = useCallback(
        (a: { x: number; y: number }, b: { x: number; y: number }) => {
            const crop = cropFromDrag(a, b, pages[pageKey]);
            if (crop) setCrop(pageKey, crop);
        },
        [pages, pageKey, setCrop],
    );

    /** Gives every page the same crop, as far as it fits. */
    const cropAll = useCallback(() => {
        const crop = doc.crops[pageKey];
        if (!crop) return;
        edit((d) => ({
            ...d,
            crops: Object.fromEntries(
                refs.map((ref) => {
                    const page = pages[ref.key];
                    return [
                        ref.key,
                        cropFromDrag(
                            { x: crop.x, y: crop.y },
                            { x: crop.x + crop.width, y: crop.y + crop.height },
                            page,
                        ) ?? crop,
                    ];
                }),
            ),
        }));
    }, [doc.crops, pageKey, refs, pages, edit]);

    /** A signature the user made in the dialog, placed like a picture. */
    const addSignature = useCallback(
        (image: SignatureImage) => {
            if (!pdf) return;
            const aspect = image.imageWidth / image.imageHeight;
            add({
                id: uuidv4(),
                kind: 'image',
                pageIndex: pageKey,
                ...image,
                box: centre({ width: IMAGE_WIDTH, height: IMAGE_WIDTH / aspect }),
            });
        },
        [pdf, pageKey, add, centre],
    );

    /** A clickable area, ready for an address. */
    const addLink = useCallback(() => {
        if (!pdf) return;
        add({
            id: uuidv4(),
            kind: 'link',
            pageIndex: pageKey,
            target: { type: 'url', url: '' },
            box: centre({ width: 120, height: 24 }),
        });
    }, [pdf, pageKey, add, centre]);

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
                    pageIndex: pageKey,
                    ...image,
                    box: centre({ width: IMAGE_WIDTH, height: IMAGE_WIDTH / aspect }),
                });
            } catch (cause) {
                console.error(cause);
                toast.error('This image could not be read.');
            }
        },
        [pdf, pageKey, add, centre],
    );

    const updateItem = useCallback(
        (id: string, patch: Partial<EditItem>, key?: string) => {
            edit(
                (d) => ({
                    ...d,
                    items: d.items.map((item) => (item.id === id ? ({ ...item, ...patch } as EditItem) : item)),
                }),
                key,
            );
        },
        [edit],
    );

    /** Changing the text or size re-measures the box, keeping its top-left corner on the page. */
    const updateText = useCallback(
        (item: TextItem, patch: TextFormat) => {
            const next = { ...item, ...patch, size: clamp(patch.size ?? item.size, MIN_SIZE, MAX_SIZE) };
            const { width, height } = measureText(next.text, next.size, next);
            updateItem(
                item.id,
                { ...next, box: keepOnPage(pages[item.pageIndex], { ...item.box, width, height }) },
                `text:${item.id}`,
            );
        },
        [pages, updateItem],
    );

    const resizeItem = useCallback(
        (id: string, box: PlacedBox) => updateItem(id, { box }, `resize:${id}`),
        [updateItem],
    );

    const moveItems = useCallback(
        (ids: string[], dx: number, dy: number) => {
            edit(
                (d) => ({
                    ...d,
                    items: d.items.map((item) =>
                        ids.includes(item.id)
                            ? {
                                  ...item,
                                  box: keepOnPage(pages[item.pageIndex], {
                                      ...item.box,
                                      x: item.box.x + dx,
                                      y: item.box.y + dy,
                                  }),
                              }
                            : item,
                    ),
                }),
                `move:${ids.join()}`,
            );
        },
        [edit, pages],
    );

    const removeItems = useCallback(
        (ids: string[]) => {
            if (ids.length === 0) return;
            edit((d) => ({ ...d, items: d.items.filter((item) => !ids.includes(item.id)) }));
            setSelection((all) => all.filter((id) => !ids.includes(id)));
        },
        [edit],
    );
    const removeSelected = useCallback(() => removeItems(selectedIds), [removeItems, selectedIds]);

    /** Ends inline editing; a new text left empty is dropped. */
    const endEditing = useCallback(() => {
        const item = items.find((i) => i.id === editingId);
        setEditingId(null);
        if (item?.kind === 'text' && !item.cover && item.text.trim() === '') removeItems([item.id]);
    }, [items, editingId, removeItems]);

    const select = useCallback((ids: string[], additive = false) => {
        setSelection((all) => (additive ? [...new Set([...all, ...ids])] : ids));
    }, []);

    const toggle = useCallback((id: string) => {
        setSelection((all) => (all.includes(id) ? all.filter((x) => x !== id) : [...all, id]));
    }, []);

    const selectAll = useCallback(() => {
        setSelection(items.filter((item) => item.pageIndex === pageKey).map((item) => item.id));
    }, [items, pageKey]);

    /** Keeps the selection for pasting. Returns the text to put on the system clipboard, or null when nothing is selected. */
    const copy = useCallback(() => {
        const chosen = items.filter((item) => selectedIds.includes(item.id));
        if (chosen.length === 0) return null;
        clipboard.current = chosen;
        pastes.current = 0;
        setCanPaste(true);
        return chosen.flatMap((item) => (item.kind === 'text' ? [item.text] : [])).join('\n');
    }, [items, selectedIds]);

    const put = useCallback(
        (source: EditItem[], dx: number, dy: number) => {
            const copies = cloneItems(source, pageKey, pages[pageKey], dx, dy);
            edit((d) => ({ ...d, items: [...d.items, ...copies] }));
            setSelection(copies.map((item) => item.id));
        },
        [edit, pageKey, pages],
    );

    const paste = useCallback(
        (at?: { x: number; y: number }) => {
            const source = clipboard.current;
            if (source.length === 0) return false;
            if (at) {
                const area = bounds(source);
                put(source, at.x - area.x, at.y - area.y);
            } else {
                const offset = source.every((item) => item.pageIndex === pageKey) ? ++pastes.current * PASTE_STEP : 0;
                put(source, offset, offset);
            }
            return true;
        },
        [put, pageKey],
    );

    const cut = useCallback(() => {
        const text = copy();
        if (text !== null) removeSelected();
        return text;
    }, [copy, removeSelected]);

    const duplicate = useCallback(() => {
        const chosen = items.filter((item) => selectedIds.includes(item.id));
        if (chosen.length > 0) put(chosen, PASTE_STEP, PASTE_STEP);
    }, [items, selectedIds, put]);

    /** Moves the selection to the top or bottom of the stack on its page. */
    const arrange = useCallback(
        (toFront: boolean) => {
            edit((d) => {
                const chosen = d.items.filter((item) => selectedIds.includes(item.id));
                const rest = d.items.filter((item) => !selectedIds.includes(item.id));
                return { ...d, items: toFront ? [...rest, ...chosen] : [...chosen, ...rest] };
            });
        },
        [edit, selectedIds],
    );

    const addInk = useCallback(
        (stroke: [number, number][]) => {
            const xs = stroke.map(([x]) => x);
            const ys = stroke.map(([, y]) => y);
            const pad = penWidth / 2;
            const left = Math.min(...xs) - pad;
            const top = Math.min(...ys) - pad;
            const width = Math.max(...xs) + pad - left;
            const height = Math.max(...ys) + pad - top;
            // A tap is two equal points, so the round cap still draws a dot.
            const points = (stroke.length === 1 ? [stroke[0], stroke[0]] : stroke).map(([x, y]): [number, number] => [
                x - left,
                y - top,
            ]);
            add({
                id: uuidv4(),
                kind: 'ink',
                pageIndex: pageKey,
                points,
                width: penWidth,
                color: penColor,
                w0: width,
                h0: height,
                box: { x: left, y: top, width, height, rotation: 0 },
            });
        },
        [pageKey, penWidth, penColor, add],
    );

    // ---- text already on the page ----
    /** Reads the current page as a picture to find text that is part of an image. */
    const scanImages = useCallback(
        async (languages: string) => {
            if (!currentRef || !current) return;
            setIsScanning(true);
            try {
                const page = await sources[currentRef.source].doc.getPage(currentRef.index + 1);
                const found = await extractImageRuns(page, pageKey, languages, current.list, turn);
                setRunState((all) => ({
                    ...all,
                    [pageKey]: { rotation: turn, list: [...current.list, ...found], scanned: true },
                }));
                if (found.length === 0) toast.info('No more text was found on this page.');
            } catch (cause) {
                console.error(cause);
                toast.error('Could not read text from the page. Download the language again and retry.');
            } finally {
                setIsScanning(false);
            }
        },
        [currentRef, current, sources, pageKey, turn],
    );

    // A page with no text layer is a scan: read it once, if the default language is already downloaded.
    const defaultLanguageSaved = useDownloaded(ocrDownloadId(OCR_LANGUAGES[0].value));
    useEffect(() => {
        if (!defaultLanguageSaved || !textMode || !current || current.scanned || current.list.length > 0 || isScanning)
            return;
        if (autoScanned.current.has(pageKey)) return;
        autoScanned.current.add(pageKey);
        void scanImages(OCR_LANGUAGES[0].value);
    }, [defaultLanguageSaved, textMode, current, isScanning, pageKey, scanImages]);

    /** Hides a line of the page and puts the same text in its place, ready to type over. */
    const editRun = useCallback(
        (run: TextRun) => {
            const page = pages[pageKey];
            const area = runArea(run);
            const canvas = document.querySelector<HTMLCanvasElement>('[data-page-stage] canvas');
            const { background, ink } = canvas
                ? sampleColors(canvas, page, area)
                : { background: '#ffffff', ink: '#000000' };
            const style = { family: run.family, bold: run.bold, italic: run.italic };
            const { width, height } = measureText(run.text, run.size, style);
            const id = uuidv4();
            add({
                id,
                kind: 'text',
                pageIndex: pageKey,
                text: run.text,
                size: run.size,
                color: ink,
                ...style,
                cover: { ...area, fill: background },
                source: run.id,
                detectedFont: run.fontName,
                box: { x: run.x, y: run.baseline - BASELINE * run.size, width, height, rotation: 0 },
            });
            setEditingId(id);
        },
        [pages, pageKey, add],
    );

    // ---- pages ----
    const rotatePage = useCallback(
        (key: number) => {
            const height = pages[key].height;
            edit((d) => ({
                ...d,
                rotations: { ...d.rotations, [key]: ((d.rotations[key] ?? 0) + 90) % 360 },
                items: d.items.map((item) => (item.pageIndex === key ? rotateItem(item, height) : item)),
                crops: d.crops[key] ? { ...d.crops, [key]: rotateCrop(d.crops[key], height) } : d.crops,
            }));
        },
        [pages, edit],
    );

    const insertRefs = useCallback(
        (
            make: (
                first: number,
                d: Doc,
            ) => { added: PageRef[]; items?: EditItem[]; rotations?: Doc['rotations']; crops?: Doc['crops'] },
        ) => {
            const { added, items: extra = [], rotations: turns = {}, crops: cut = {} } = make(nextKey(doc), doc);
            const where = position + 1;
            edit((d) => {
                const all = d.pages.length ? d.pages : base;
                return {
                    items: [...d.items, ...extra],
                    pages: [...all.slice(0, where), ...added, ...all.slice(where)],
                    rotations: { ...d.rotations, ...turns },
                    crops: { ...d.crops, ...cut },
                };
            });
            setRawKey(added[0].key);
        },
        [doc, edit, nextKey, base, position],
    );

    const addBlankPage = useCallback(() => {
        const { width, height } = pages[pageKey];
        insertRefs((key) => ({ added: [{ key, source: 0, index: 0, blank: { width, height } }] }));
    }, [insertRefs, pages, pageKey]);

    const duplicatePage = useCallback(
        (key: number) => {
            const ref = refs.find((r) => r.key === key);
            if (!ref) return;
            insertRefs((next, d) => ({
                added: [{ ...ref, key: next }],
                rotations: { [next]: d.rotations[key] ?? 0 },
                crops: d.crops[key] ? { [next]: d.crops[key] } : {},
                items: d.items
                    .filter((item) => item.pageIndex === key)
                    .map((item) => ({ ...item, id: uuidv4(), pageIndex: next })),
            }));
        },
        [insertRefs, refs],
    );

    const addPagesFrom = useCallback(
        async (file: File) => {
            try {
                const extra = await openPdf(file);
                const source = extrasRef.current.length + 1;
                extrasRef.current = [...extrasRef.current, extra];
                setExtras(extrasRef.current);
                insertRefs((first) => ({ added: extra.pages.map((_, i) => ({ key: first + i, source, index: i })) }));
                toast.success(`Added ${extra.pages.length} page${extra.pages.length === 1 ? '' : 's'}.`);
            } catch (cause) {
                console.error(cause);
                toast.error(cause instanceof PdfError ? cause.message : 'This PDF could not be added.');
            }
        },
        [insertRefs],
    );

    const removePage = useCallback(
        (key: number) => {
            if (refs.length <= 1) return;
            const at = refs.findIndex((ref) => ref.key === key);
            const left = refs.filter((ref) => ref.key !== key);
            edit((d) => ({
                ...d,
                pages: (d.pages.length ? d.pages : base).filter((ref) => ref.key !== key),
                items: d.items.filter((item) => item.pageIndex !== key),
            }));
            if (key === pageKey) setRawKey(left[Math.min(at, left.length - 1)].key);
        },
        [refs, base, edit, pageKey],
    );

    const movePage = useCallback(
        (from: number, delta: -1 | 1) => {
            const to = from + delta;
            if (to < 0 || to >= refs.length) return;
            const next = [...refs];
            [next[from], next[to]] = [next[to], next[from]];
            edit((d) => ({ ...d, pages: next }));
        },
        [refs, edit],
    );

    const reorderPage = useCallback(
        (from: number, to: number) => {
            if (from === to || from < 0 || to < 0 || from >= refs.length || to >= refs.length) return;
            const next = [...refs];
            next.splice(to, 0, ...next.splice(from, 1));
            edit((d) => ({ ...d, pages: next }));
        },
        [refs, edit],
    );

    /** Goes to the nth page (1 is the first), clamped to the pages that exist. */
    const goToPosition = useCallback(
        (n: number) => setRawKey(refs[clamp(Math.round(n) - 1, 0, refs.length - 1)].key),
        [refs],
    );

    const download = useCallback(async () => {
        if (!pdf) return;
        const skipped = unsavable(forms.values);
        if (skipped.length > 0)
            toast.warning('Some form text has characters a PDF form cannot hold. Those fields stay as they were.');
        setIsSaving(true);
        try {
            const bytes = await exportEdited(
                sources,
                [...items, ...stampItems(refs, pages, stamps)],
                refs,
                rotations,
                Object.fromEntries(customFonts.map((font) => [font.id, font.data])),
                eraseOriginal,
                forms.values,
                doc.crops,
            );
            downloadPdf(password ? await protectBytes(bytes, password) : bytes, `edited_${pdf.file.name}`);
        } catch (cause) {
            console.error(cause);
            toast.error(password && cause instanceof Error ? cause.message : 'Failed to save the PDF.');
        } finally {
            setIsSaving(false);
        }
    }, [
        pdf,
        sources,
        items,
        refs,
        pages,
        rotations,
        customFonts,
        eraseOriginal,
        forms.values,
        doc.crops,
        stamps,
        password,
    ]);

    // ---- fonts ----
    /** Registers font bytes with the browser, so they can be measured and shown, and keeps them for saving. */
    const registerFont = useCallback(async (name: string, data: ArrayBuffer): Promise<FontFamily> => {
        const known = fontIds.current.get(name);
        if (known) return `custom:${known}`;
        const id = uuidv4();
        const face = new FontFace(customFace(`custom:${id}`), data.slice(0));
        await face.load();
        document.fonts.add(face);
        faces.current.push(face);
        fontIds.current.set(name, id);
        setCustomFonts((all) => [...all, { id, name, data }]);
        return `custom:${id}`;
    }, []);

    /** Reads a font file. Returns its family, or null after telling the user why not. */
    const addFontFile = useCallback(
        async (file: File): Promise<FontFamily | null> => {
            if (!FONT_FILE.test(file.name)) return fail('Choose a .ttf, .otf or .woff font file.');
            try {
                return await registerFont(file.name.replace(FONT_FILE, ''), await file.arrayBuffer());
            } catch (cause) {
                console.error(cause);
                toast.error('This font file could not be read.');
                return null;
            }
        },
        [registerFont],
    );

    /** Asks the browser, once, for the fonts installed on this computer. */
    const showSystemFonts = useCallback(async () => {
        const query = (window as Window & { queryLocalFonts?: () => Promise<SystemFont[]> }).queryLocalFonts;
        if (!query) return;
        try {
            const found = await query.call(window);
            setSystemFonts([...found].sort((a, b) => a.fullName.localeCompare(b.fullName)));
        } catch (cause) {
            console.error(cause);
            toast.error('The fonts on this computer were not shared.');
        }
    }, []);

    /** Turns a font menu choice into a family; a computer font is read when it is first picked. */
    const resolveFont = useCallback(
        async (choice: string): Promise<FontFamily | null> => {
            if (!choice.startsWith('system:')) return choice as FontFamily;
            const font = systemFonts[Number(choice.slice(7))];
            try {
                const blob = await font.blob();
                return await registerFont(font.fullName, await blob.arrayBuffer());
            } catch (cause) {
                console.error(cause);
                toast.error('This font could not be read.');
                return null;
            }
        },
        [systemFonts, registerFont],
    );

    /** The font of this computer that has the name the PDF gave a line, if the fonts were shared. */
    const matchSystemFont = useCallback(
        (name: string | undefined) => {
            const plain = (value: string) =>
                value
                    .toLowerCase()
                    .replace(/[^a-z0-9]/g, '')
                    .replace(/(mt|ps)/g, '');
            const wanted = name ? plain(name.replace(/[-,]?(regular|roman)$/i, '')) : '';
            return wanted
                ? systemFonts.findIndex((font) => plain(font.fullName.replace(/ regular$/i, '')) === wanted)
                : -1;
        },
        [systemFonts],
    );

    /** Content that "Erase the original" would act on. */
    const canErase = useMemo(
        () =>
            items.some(
                (item) => refs.some((ref) => ref.key === item.pageIndex) && hidesContent(item) && !isRedaction(item),
            ),
        [items, refs],
    );

    return {
        pdf,
        eraseOriginal,
        setEraseOriginal,
        canErase,
        matchSystemFont,
        customFonts,
        systemFonts,
        addFontFile,
        showSystemFonts,
        resolveFont,
        sources,
        error,
        isLoading,
        isSaving,
        items,
        selectedIds,
        editingId,
        refs,
        pageKey,
        position,
        currentRef,
        pages,
        rotations,
        textMode,
        runs: current?.list,
        scanned: current?.scanned ?? false,
        isScanning,
        drawMode,
        penColor,
        penWidth,
        canUndo: history.past.length > 0,
        canRedo: history.future.length > 0,
        canPaste,
        setTextMode,
        setDrawMode,
        setPenColor,
        setPenWidth,
        setEditingId,
        undo: () => setHistory(undo),
        redo: () => setHistory(redo),
        openFile,
        reset,
        addText,
        addShape,
        addFigure,
        addNote,
        addSignature,
        addLink,
        password,
        setPassword,
        addRedaction,
        redactMatches,
        crop: doc.crops[pageKey],
        crops: doc.crops,
        cropMode,
        setCropMode,
        cropTo,
        setCrop,
        cropAll,
        stamps,
        setStamps,
        stampPreview: stampItems(refs, pages, stamps, pageKey),
        markRun,
        markup,
        setMarkup,
        find,
        forms,
        addImage,
        addInk,
        updateItem,
        updateText,
        resizeItem,
        moveItems,
        removeItems,
        removeSelected,
        endEditing,
        select,
        toggle,
        selectAll,
        copy,
        cut,
        paste,
        duplicate,
        arrange,
        scanImages,
        editRun,
        rotatePage,
        addBlankPage,
        duplicatePage,
        addPagesFrom,
        removePage,
        movePage,
        reorderPage,
        goToPosition,
        setPageKey: setRawKey,
        download,
    };
}
