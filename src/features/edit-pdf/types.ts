import type { PlacedBox } from '@/features/sign-pdf/placement';

interface ItemBase {
    id: string;
    /** Index in the original file, so reordering pages never moves an edit. */
    pageIndex: number;
    box: PlacedBox;
}

export type FontFamily = 'sans' | 'serif' | 'mono';

/** The area of the page an edit hides, in view-space points. */
export interface Cover {
    x: number;
    y: number;
    width: number;
    height: number;
    fill: string;
}

export interface TextItem extends ItemBase {
    kind: 'text';
    text: string;
    /** PDF points. */
    size: number;
    color: string;
    family: FontFamily;
    bold: boolean;
    italic: boolean;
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
}

export interface ImageItem extends ItemBase {
    kind: 'image';
    dataUrl: string;
    imageWidth: number;
    imageHeight: number;
}

export type EditItem = TextItem | ShapeItem | ImageItem;

export const SHAPE_PRESETS = {
    highlight: { label: 'Highlight', fill: '#fde047', multiply: true, width: 160, height: 16 },
    cover: { label: 'White box', fill: '#ffffff', multiply: false, width: 120, height: 24 },
    black: { label: 'Black box', fill: '#000000', multiply: false, width: 120, height: 24 },
} as const;

export type ShapePreset = keyof typeof SHAPE_PRESETS;

export const TEXT_COLORS = ['#000000', '#1d4ed8', '#dc2626', '#15803d'] as const;
