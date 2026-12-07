import type { PlacedBox } from '@/features/sign-pdf/placement';

/** One page of the result. Pages of the file keep their own index as key; added pages get new keys. */
export interface PageRef {
    key: number;
    /** 0 is the open file, higher numbers are PDFs added later. */
    source: number;
    /** Page index inside that source. */
    index: number;
    /** Set for a blank page, in points. */
    blank?: { width: number; height: number };
}

interface ItemBase {
    id: string;
    /** Key of the page this sits on, so reordering pages never moves an edit. */
    pageIndex: number;
    box: PlacedBox;
}

/** The three built-in PDF fonts, or a font the user added (`custom:` and its id). */
export type FontFamily = 'sans' | 'serif' | 'mono' | `custom:${string}`;

export const STANDARD_FONTS = [
    { value: 'sans', label: 'Helvetica' },
    { value: 'serif', label: 'Times' },
    { value: 'mono', label: 'Courier' },
] as const satisfies readonly { value: FontFamily; label: string }[];

/** The part of a page to keep, in view-space points. */
export interface Crop {
    x: number;
    y: number;
    width: number;
    height: number;
}

/** The area of the page an edit hides, in view-space points. */
export interface Cover {
    x: number;
    y: number;
    width: number;
    height: number;
    fill: string;
}

export type TextAlign = 'left' | 'center' | 'right';

/** Everything about a text item that the formatting controls and shortcuts can change. */
export type TextFormat = Partial<
    Pick<
        TextItem,
        | 'text'
        | 'size'
        | 'color'
        | 'family'
        | 'bold'
        | 'italic'
        | 'underline'
        | 'strike'
        | 'align'
        | 'lineHeight'
        | 'letterSpacing'
        | 'highlight'
        | 'script'
        | 'opacity'
    >
>;

export interface TextItem extends ItemBase {
    kind: 'text';
    text: string;
    /** PDF points. */
    size: number;
    color: string;
    family: FontFamily;
    bold: boolean;
    italic: boolean;
    underline?: boolean;
    strike?: boolean;
    /** Where the lines sit in the box when the text has more than one line. */
    align?: TextAlign;
    /** Line spacing as a multiple of the font size. */
    lineHeight?: number;
    /** Extra space after every character, in points. */
    letterSpacing?: number;
    /** Colour behind the text, like Word's text highlight. */
    highlight?: string;
    script?: 'super' | 'sub';
    /** 0 to 1; stamps such as a watermark are drawn see-through. */
    opacity?: number;
    /** The font name found in the PDF for a line of existing text. */
    detectedFont?: string;
    /** Set when this replaces text that was already on the page; removing the item brings the original back. */
    cover?: Cover;
    /** Which run of the page this replaces, so it is not offered for editing twice. */
    source?: string;
}

/** A line of text already on the page, found by pdf.js. All numbers are view-space points. */
export interface TextRun {
    id: string;
    text: string;
    /** Left edge and baseline. */
    x: number;
    baseline: number;
    width: number;
    size: number;
    family: FontFamily;
    /** The font the PDF names for this line, such as `Calibri-Bold`. */
    fontName?: string;
    bold: boolean;
    italic: boolean;
    /** Set for text read from a picture: the area to hide, which is not derived from the font size. */
    area?: { x: number; y: number; width: number; height: number };
}

export interface ShapeItem extends ItemBase {
    kind: 'shape';
    fill: string;
    /** Multiply keeps the text under a highlight readable. */
    multiply: boolean;
    /** A redaction: what is under it is removed from the saved file, not only covered. */
    redact?: boolean;
}

export interface ImageItem extends ItemBase {
    kind: 'image';
    dataUrl: string;
    imageWidth: number;
    imageHeight: number;
}

/** One freehand stroke. Points are relative to the item's box when it was drawn (w0 x h0). */
export interface InkItem extends ItemBase {
    kind: 'ink';
    points: [number, number][];
    /** Pen width in points at the drawn size. */
    width: number;
    color: string;
    w0: number;
    h0: number;
}

/** An outlined rectangle or ellipse, or a line or arrow from the top-left to the bottom-right corner of its box. */
export interface FigureItem extends ItemBase {
    kind: 'figure';
    figure: 'rect' | 'ellipse' | 'line' | 'arrow' | 'underline' | 'strikeout';
    color: string;
    /** Stroke width in points. */
    width: number;
    /** Draws a line or arrow from the bottom-left to the top-right corner instead. */
    flip?: boolean;
}

/** A comment pinned to the page. It is saved as a real PDF note, so other readers list it as a comment. */
export interface NoteItem extends ItemBase {
    kind: 'note';
    text: string;
}

/** A clickable area: it opens a web address, an email, or another page of the document. */
export interface LinkItem extends ItemBase {
    kind: 'link';
    target: { type: 'url'; url: string } | { type: 'page'; key: number };
}

export const NOTE_SIZE = 22;

/** Which kind of mark a click on a line of text adds. */
export type MarkupKind = 'highlight' | 'underline' | 'strikeout';

export type EditItem = TextItem | ShapeItem | ImageItem | InkItem | FigureItem | NoteItem | LinkItem;

export const PEN_WIDTHS = [
    { label: 'Thin', value: 1.5 },
    { label: 'Medium', value: 3 },
    { label: 'Thick', value: 6 },
] as const;

export const SHAPE_PRESETS = {
    highlight: { label: 'Highlight', fill: '#fde047', multiply: true, width: 160, height: 16 },
    cover: { label: 'White box', fill: '#ffffff', multiply: false, width: 120, height: 24 },
    black: { label: 'Black box', fill: '#000000', multiply: false, width: 120, height: 24 },
} as const;

export const FIGURES = {
    rect: { label: 'Rectangle', width: 120, height: 70 },
    ellipse: { label: 'Ellipse', width: 120, height: 70 },
    line: { label: 'Line', width: 120, height: 40 },
    arrow: { label: 'Arrow', width: 120, height: 40 },
    underline: { label: 'Underline', width: 120, height: 14 },
    strikeout: { label: 'Strikethrough', width: 120, height: 14 },
} as const;

export type FigureKind = keyof typeof FIGURES;

export type ShapePreset = keyof typeof SHAPE_PRESETS;

export const TEXT_COLORS = ['#000000', '#1d4ed8', '#dc2626', '#15803d'] as const;
