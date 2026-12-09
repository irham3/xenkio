import type { PDFDocument, PDFImage } from 'pdf-lib';
import { embedFont, measureText, type FontChoice, type Layer, type Mark } from '@/features/pdf-overlay/lib/draw';
import { anchorCentre, boundsOf, tileCentres, type Anchor, type Point } from '@/features/pdf-overlay/lib/geometry';
import { parsePageRange, selectedPages } from '@/features/pdf-overlay/lib/page-range';
import type { PrepareStamper } from '@/features/pdf-overlay/lib/stamp';

export interface WatermarkImage {
    name: string;
    bytes: Uint8Array;
    type: 'png' | 'jpg';
    width: number;
    height: number;
}

export interface WatermarkSettings {
    mode: 'text' | 'image';
    text: string;
    font: FontChoice;
    bold: boolean;
    size: number;
    color: string;
    image: WatermarkImage | null;
    /** Image width as a percentage of the visible page width. */
    scale: number;
    /** 0 to 1. */
    opacity: number;
    /** Degrees, clockwise on screen. */
    rotation: number;
    layout: 'single' | 'tile';
    position: Anchor;
    margin: number;
    pages: string;
    layer: Layer;
}

export const DEFAULT_SETTINGS: WatermarkSettings = {
    mode: 'text',
    text: 'CONFIDENTIAL',
    font: 'sans',
    bold: true,
    size: 60,
    color: '#b83a2b',
    image: null,
    scale: 40,
    opacity: 0.25,
    rotation: -45,
    layout: 'single',
    position: 'middle-center',
    margin: 36,
    pages: '',
    layer: 'over',
};

/** Centres for one page: one spot, or a tiled pattern, for a box of the given size. */
export function centresFor(
    settings: Pick<WatermarkSettings, 'layout' | 'position' | 'margin' | 'rotation'>,
    view: { width: number; height: number },
    width: number,
    height: number,
    gap: number,
): Point[] {
    const bounds = boundsOf(width, height, settings.rotation);
    return settings.layout === 'tile'
        ? tileCentres(view, bounds, gap)
        : [anchorCentre(view, settings.position, settings.margin, bounds)];
}

/** True when there is something to draw with these settings. */
export function hasContent(settings: WatermarkSettings): boolean {
    return settings.mode === 'text' ? settings.text.trim().length > 0 : settings.image !== null;
}

export function watermarkStamper(settings: WatermarkSettings): PrepareStamper {
    return async (doc: PDFDocument) => {
        const range = parsePageRange(settings.pages);
        const runs = range.ok ? range.runs : [];
        let chosen: { pageCount: number; pages: Set<number> } | null = null;
        const isChosen = (index: number, pageCount: number) => {
            if (chosen?.pageCount !== pageCount) chosen = { pageCount, pages: new Set(selectedPages(runs, pageCount)) };
            return chosen.pages.has(index);
        };
        const text = settings.text.trim();
        const font = settings.mode === 'text' ? await embedFont(doc, settings.font, settings.bold) : null;
        let image: PDFImage | null = null;
        if (settings.mode === 'image' && settings.image) {
            const { bytes, type } = settings.image;
            image = type === 'png' ? await doc.embedPng(bytes) : await doc.embedJpg(bytes);
        }

        return {
            layer: settings.layer,
            marksFor: ({ index, pageCount, view }) => {
                if (!isChosen(index, pageCount)) return [];
                const common = { opacity: settings.opacity, rotation: settings.rotation };
                if (font && text) {
                    const { width, height } = measureText(font, text, settings.size);
                    return centresFor(settings, view, width, height, settings.size * 1.5).map((centre): Mark => ({
                        kind: 'text',
                        role: 'Watermark',
                        text,
                        font,
                        size: settings.size,
                        color: settings.color,
                        centre,
                        ...common,
                    }));
                }
                const picture = image;
                if (picture) {
                    const width = (view.width * settings.scale) / 100;
                    const height = (width * picture.height) / picture.width;
                    return centresFor(settings, view, width, height, width * 0.35).map((centre): Mark => ({
                        kind: 'image',
                        role: 'Watermark',
                        image: picture,
                        width,
                        height,
                        centre,
                        ...common,
                    }));
                }
                return [];
            },
        };
    };
}
