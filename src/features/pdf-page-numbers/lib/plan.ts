import type { PDFDocument } from 'pdf-lib';
import { drawableText, embedFont, measureText, type FontChoice, type TextMark } from '@/features/pdf-overlay/lib/draw';
import { anchorCentre, type Anchor } from '@/features/pdf-overlay/lib/geometry';
import {
    baseName,
    batesLabel,
    fillTemplate,
    numberLabel,
    todayLabel,
    type NumberFormat,
} from '@/features/pdf-overlay/lib/labels';
import { parsePageRange, selectedPages } from '@/features/pdf-overlay/lib/page-range';
import type { PrepareStamper } from '@/features/pdf-overlay/lib/stamp';

export type EdgeSpot = Extract<Anchor, `top-${string}` | `bottom-${string}`>;

export const EDGE_SPOTS: EdgeSpot[] = [
    'top-left',
    'top-center',
    'top-right',
    'bottom-left',
    'bottom-center',
    'bottom-right',
];

export interface NumberSettings {
    showNumbers: boolean;
    position: EdgeSpot;
    format: NumberFormat;
    /** Used when format is "custom", for example "{n}/{total}". */
    template: string;
    start: number;
    /** Pages that get anything at all, for example "2-" to skip a cover. Empty means all. */
    pages: string;
    /** Header and footer text by spot, with {n}, {total}, {file} and {date}. */
    text: Record<EdgeSpot, string>;
    bates: boolean;
    batesPrefix: string;
    batesDigits: number;
    batesStart: number;
    batesPosition: EdgeSpot;
    font: FontChoice;
    bold: boolean;
    size: number;
    color: string;
    margin: number;
}

export const DEFAULT_SETTINGS: NumberSettings = {
    showNumbers: true,
    position: 'bottom-center',
    format: 'n',
    template: '{n} / {total}',
    start: 1,
    pages: '',
    text: {
        'top-left': '',
        'top-center': '',
        'top-right': '',
        'bottom-left': '',
        'bottom-center': '',
        'bottom-right': '',
    },
    bates: false,
    batesPrefix: 'ABC',
    batesDigits: 6,
    batesStart: 1,
    batesPosition: 'bottom-right',
    font: 'sans',
    bold: false,
    size: 11,
    color: '#1f1f1f',
    margin: 28,
};

/** Every piece of text the settings can put on a page, for checking the characters. */
export function typedText(settings: NumberSettings): string {
    return [
        ...Object.values(settings.text),
        settings.format === 'custom' ? settings.template : '',
        settings.bates ? settings.batesPrefix : '',
    ].join('');
}

/** The text for each spot on one page, given its place among the numbered pages. */
export function spotTexts(
    settings: NumberSettings,
    position: number,
    numbered: number,
    file: string,
    date: string,
): Map<EdgeSpot, string> {
    const n = settings.start + position;
    const context = { n, total: settings.start + numbered - 1, file, date };
    const parts = new Map<EdgeSpot, string[]>();
    const add = (spot: EdgeSpot, value: string) => {
        if (value.trim()) parts.set(spot, [...(parts.get(spot) ?? []), value]);
    };
    for (const spot of EDGE_SPOTS) add(spot, fillTemplate(settings.text[spot], context));
    if (settings.showNumbers) add(settings.position, numberLabel(settings.format, context, settings.template));
    if (settings.bates) {
        add(
            settings.batesPosition,
            batesLabel(settings.batesPrefix, settings.batesStart + position, settings.batesDigits),
        );
    }
    return new Map([...parts].map(([spot, values]) => [spot, values.join('   ')]));
}

export function numberStamper(settings: NumberSettings, date = todayLabel()): PrepareStamper {
    return async (doc: PDFDocument, fileName: string) => {
        const font = await embedFont(doc, settings.font, settings.bold);
        const range = parsePageRange(settings.pages);
        const runs = range.ok ? range.runs : [];
        const file = drawableText(baseName(fileName));
        // Positions among the chosen pages, worked out once per document length.
        let cache: { pageCount: number; order: Map<number, number> } | null = null;
        const orderOf = (pageCount: number) => {
            if (cache?.pageCount !== pageCount) {
                const pages = selectedPages(runs, pageCount);
                cache = { pageCount, order: new Map(pages.map((page, position) => [page, position])) };
            }
            return cache.order;
        };

        return {
            layer: 'over',
            marksFor: ({ index, pageCount, view }) => {
                const order = orderOf(pageCount);
                const position = order.get(index);
                if (position === undefined) return [];
                const marks: TextMark[] = [];
                spotTexts(settings, position, order.size, file, date).forEach((text, spot) => {
                    const { width, height } = measureText(font, text, settings.size);
                    marks.push({
                        kind: 'text',
                        text,
                        font,
                        size: settings.size,
                        color: settings.color,
                        opacity: 1,
                        rotation: 0,
                        centre: anchorCentre(view, spot, settings.margin, { width, height }),
                    });
                });
                return marks;
            },
        };
    };
}
