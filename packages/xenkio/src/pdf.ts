import type { PDFDocument } from 'pdf-lib';
import { mergePdfFiles } from '@/features/merge-pdf/lib/merge';
import { describeLoadError, loadPdfDocument, turnPage } from '@/features/merge-pdf/lib/pdf-utils';
import { cleanPdf, editPdf, readPdf } from '@/features/metadata-editor/lib/pdf';
import { unsupportedCharacters } from '@/features/pdf-overlay/lib/draw';
import { parsePageRange, selectedPages } from '@/features/pdf-overlay/lib/page-range';
import { describeStampError, stampFile, type PrepareStamper } from '@/features/pdf-overlay/lib/stamp';
import { DEFAULT_SETTINGS as NUMBER_DEFAULTS, numberStamper } from '@/features/pdf-page-numbers/lib/plan';
import { splitDocument } from '@/features/split-pdf/lib/split';
import { DEFAULT_SETTINGS as WATERMARK_DEFAULTS, watermarkStamper } from '@/features/watermark-pdf/lib/plan';

/** PDF bytes, with a name if you want it in error messages and in the {file} placeholder. */
export type PdfInput = Uint8Array | { name: string; data: Uint8Array };

export interface MergeOptions {
    /** Fit every page onto this sheet. Without it, pages keep their own size. */
    pageSize?: 'a4' | 'letter' | 'legal';
}

export type SplitOptions =
    | {
          /** Pages to take, such as "1-3, 5, 8-". */
          pages: string;
          /** One file per comma separated part, one file per page, or everything in a single file. */
          output?: 'ranges' | 'pages' | 'merged';
      }
    | {
          /** Pack consecutive pages into files no larger than this. A single larger page gets its own file. */
          maxBytes: number;
      };

export interface PdfPart {
    /** A short name for the part, such as "pages-1-3". */
    label: string;
    data: Uint8Array;
}

export interface RotateOptions {
    /** Clockwise, added to the rotation a page already has. */
    degrees: 90 | 180 | 270;
    /** Pages to turn, such as "1-3, 5". Empty means all. */
    pages?: string;
}

export interface WatermarkOptions {
    text: string;
    /** Pages to mark, such as "2-". Empty means all. */
    pages?: string;
    /** Font size in points. */
    size?: number;
    /** Hex colour such as "#b83a2b". */
    color?: string;
    /** 0 to 1. */
    opacity?: number;
    /** Degrees, clockwise. */
    rotation?: number;
    layout?: 'single' | 'tile';
    /** Draw under the page content instead of over it. */
    behind?: boolean;
}

export interface PageNumberOptions {
    position?: 'top-left' | 'top-center' | 'top-right' | 'bottom-left' | 'bottom-center' | 'bottom-right';
    /** Text for each page, with {n}, {total}, {file} and {date}. */
    template?: string;
    /** The number on the first numbered page. */
    start?: number;
    /** Pages to number, such as "2-" to skip a cover. Empty means all. */
    pages?: string;
    /** Font size in points. */
    size?: number;
}

export interface PdfMetadata {
    title: string;
    author: string;
    subject: string;
    keywords: string;
    creator: string;
    producer: string;
    /** ISO 8601, or empty. */
    created: string;
    /** ISO 8601, or empty. */
    modified: string;
    /** Changing a signed PDF makes its signature invalid. */
    signed: boolean;
}

export type PdfMetadataChanges = Partial<Omit<PdfMetadata, 'signed'>>;

const METADATA_KEYS = [
    ['title', 'Title'],
    ['author', 'Author'],
    ['subject', 'Subject'],
    ['keywords', 'Keywords'],
    ['creator', 'Creator'],
    ['producer', 'Producer'],
    ['created', 'CreationDate'],
    ['modified', 'ModDate'],
] as const satisfies [keyof PdfMetadataChanges, string][];

const SHEETS = { a4: 'A4', letter: 'LETTER', legal: 'LEGAL' } as const;

function named(input: PdfInput, fallback = 'document.pdf'): { name: string; data: Uint8Array<ArrayBuffer> } {
    const { name, data } = input instanceof Uint8Array ? { name: fallback, data: input } : input;
    return { name, data: new Uint8Array(data) };
}

const openError = (name: string, cause: unknown): Error =>
    new Error(`Could not open "${name}": ${describeLoadError(cause)}.`, { cause });

async function open(input: PdfInput): Promise<PDFDocument> {
    const { name, data } = named(input);
    try {
        return await loadPdfDocument(data.buffer, { updateMetadata: false });
    } catch (error) {
        throw openError(name, error);
    }
}

function chosenPages(pages: string, pageCount: number): number[] {
    const range = parsePageRange(pages);
    if (!range.ok) throw new Error(range.error);
    const chosen = selectedPages(range.runs, pageCount);
    if (chosen.length === 0) throw new Error(`No page matches "${pages}". The PDF has ${pageCount}.`);
    return chosen;
}

async function stamp(input: PdfInput, pages: string, prepare: PrepareStamper): Promise<Uint8Array> {
    const { name, data } = named(input);
    chosenPages(pages, (await open(input)).getPageCount());
    try {
        const { signal } = new AbortController();
        const { blob } = await stampFile(new File([data], name), prepare, 0, signal, () => {});
        return new Uint8Array(await blob.arrayBuffer());
    } catch (error) {
        throw new Error(describeStampError(error), { cause: error });
    }
}

function requireDrawable(text: string): void {
    const missing = unsupportedCharacters(text);
    if (missing.length) throw new Error(`These characters cannot be drawn: ${missing.join(' ')}`);
}

/** Joins PDFs in the order given. Links inside each file keep working. */
export async function mergePdfs(files: PdfInput[], { pageSize }: MergeOptions = {}): Promise<Uint8Array> {
    if (files.length === 0) throw new Error('Add at least one PDF.');
    return mergePdfFiles(
        files.map((file, index) => {
            const { name, data } = named(file, `document ${index + 1}`);
            return {
                id: String(index),
                file: new File([data], name),
                name,
                size: data.byteLength,
                pageCount: 0,
                rotation: 0,
            };
        }),
        pageSize ? 'standard' : 'default',
        SHEETS[pageSize ?? 'a4'],
    );
}

/** Splits a PDF by page ranges or by file size. */
export async function splitPdf(file: PdfInput, options: SplitOptions): Promise<PdfPart[]> {
    const source = await open(file);
    const shared = { pageOrder: source.getPageIndices().map((index) => index + 1), rotations: {} };
    const parts = await splitDocument(
        source,
        'maxBytes' in options
            ? { mode: 'fixed_size', limitBytes: options.maxBytes, ...shared }
            : { mode: 'custom', ranges: options.pages, output: options.output ?? 'ranges', ...shared },
        () => {},
    );
    return parts.map(({ label, bytes }) => ({ label, data: bytes }));
}

/** Turns pages clockwise. */
export async function rotatePdf(file: PdfInput, { degrees, pages = '' }: RotateOptions): Promise<Uint8Array> {
    const document = await open(file);
    for (const index of chosenPages(pages, document.getPageCount())) turnPage(document.getPage(index), degrees);
    return document.save();
}

/** Draws text across pages. The text uses a standard PDF font, so it covers Latin letters only. */
export async function watermarkPdf(file: PdfInput, options: WatermarkOptions): Promise<Uint8Array> {
    const {
        text,
        pages = '',
        size = WATERMARK_DEFAULTS.size,
        color = WATERMARK_DEFAULTS.color,
        opacity = WATERMARK_DEFAULTS.opacity,
        rotation = WATERMARK_DEFAULTS.rotation,
        layout = WATERMARK_DEFAULTS.layout,
        behind = false,
    } = options;
    if (!text.trim()) throw new Error('Give the watermark some text.');
    if (!/^#?[0-9a-f]{6}$/i.test(color)) throw new Error('Give the colour as six hex digits, such as #b83a2b.');
    requireDrawable(text);
    const layer = behind ? 'behind' : 'over';
    const settings = { ...WATERMARK_DEFAULTS, text, pages, size, color, opacity, rotation, layout, layer } as const;
    return stamp(file, pages, watermarkStamper(settings));
}

/** Prints page numbers, and writes them as the PDF's page labels too. */
export async function numberPdfPages(file: PdfInput, options: PageNumberOptions = {}): Promise<Uint8Array> {
    const {
        template = '{n}',
        pages = '',
        position = NUMBER_DEFAULTS.position,
        start = NUMBER_DEFAULTS.start,
        size = NUMBER_DEFAULTS.size,
    } = options;
    requireDrawable(template);
    const settings = { ...NUMBER_DEFAULTS, format: 'custom', template, pages, position, start, size } as const;
    return stamp(file, pages, numberStamper(settings));
}

/** Reads the title, author, dates and other document properties. */
export async function readPdfMetadata(file: PdfInput): Promise<PdfMetadata> {
    const { name, data } = named(file);
    const { values, signed } = await readPdf(data).catch((error: unknown) => {
        throw openError(name, error);
    });
    return {
        title: values.Title,
        author: values.Author,
        subject: values.Subject,
        keywords: values.Keywords,
        creator: values.Creator,
        producer: values.Producer,
        created: values.CreationDate,
        modified: values.ModDate,
        signed,
    };
}

/** Changes the properties you name and keeps the others. An empty string removes one. */
export async function setPdfMetadata(file: PdfInput, changes: PdfMetadataChanges): Promise<Uint8Array> {
    const { name, data } = named(file);
    const values: Record<string, string> = {};
    for (const [key, target] of METADATA_KEYS) {
        const value = changes[key];
        if (value === undefined) continue;
        const isDate = key === 'created' || key === 'modified';
        if (isDate && value && Number.isNaN(Date.parse(value))) throw new Error(`"${value}" is not a date.`);
        values[target] = value;
    }
    return editPdf(data, values).catch((error: unknown) => {
        throw openError(name, error);
    });
}

/** Removes the document properties, XMP and the leftovers of earlier versions. */
export async function removePdfMetadata(file: PdfInput): Promise<Uint8Array> {
    const { name, data } = named(file);
    return cleanPdf(data).catch((error: unknown) => {
        throw openError(name, error);
    });
}
