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
import { isBlankPage } from '@/features/pdf-overlay/lib/blank';
import {
    readPageLabels,
    writePageLabels,
    type LabelStyle,
    type PageLabel,
} from '@/features/pdf-overlay/lib/page-labels';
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
    /** Pages with nothing drawn on them keep their place in the count but get no number or text. */
    skipBlank: boolean;
    /** Write the printed numbers as the PDF's page labels, so a viewer's page box shows them too. */
    pageLabels: boolean;
    bates: boolean;
    /** Each file's Bates numbers carry on from the file before it. */
    batesContinue: boolean;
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
    skipBlank: false,
    pageLabels: true,
    bates: false,
    batesContinue: true,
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
    { blank = false, batesOffset = 0 }: { blank?: boolean; batesOffset?: number } = {},
): Map<EdgeSpot, string> {
    const n = settings.start + position;
    const context = { n, total: settings.start + numbered - 1, file, date };
    const parts = new Map<EdgeSpot, string[]>();
    const add = (spot: EdgeSpot, value: string) => {
        if (value.trim()) parts.set(spot, [...(parts.get(spot) ?? []), value]);
    };
    if (!blank) {
        for (const spot of EDGE_SPOTS) add(spot, fillTemplate(settings.text[spot], context));
        if (settings.showNumbers) add(settings.position, numberLabel(settings.format, context, settings.template));
    }
    // Bates numbers mark every page of a production, blank or not.
    if (settings.bates) {
        add(
            settings.batesPosition,
            batesLabel(settings.batesPrefix, settings.batesStart + batesOffset + position, settings.batesDigits),
        );
    }
    return new Map([...parts].map(([spot, values]) => [spot, values.join('   ')]));
}

/** The page-label style that matches the printed number, or null when the labels cannot follow it. */
export function labelStyleFor(settings: NumberSettings): LabelStyle | null {
    if (!settings.showNumbers || !settings.pageLabels || settings.start < 1) return null;
    if (settings.format === 'roman-lower') return 'r';
    if (settings.format === 'roman-upper') return 'R';
    if (settings.format === 'custom' && !/\{n\}/i.test(settings.template)) return null;
    return 'D';
}

/**
 * Labels for every page: numbered pages get their printed number, the others keep the label the file
 * already had. Without one, pages before the first number read i, ii, iii as front matter does.
 */
export function pageLabelsFor(
    style: LabelStyle,
    start: number,
    order: Map<number, number>,
    pageCount: number,
    existing: PageLabel[] | null,
): PageLabel[] {
    const first = Math.min(...order.keys());
    return Array.from({ length: pageCount }, (_, index): PageLabel => {
        const position = order.get(index);
        if (position !== undefined) return { style, prefix: '', value: start + position };
        if (existing) return existing[index];
        return { style: index < first ? 'r' : 'D', prefix: '', value: index + 1 };
    });
}

export function numberStamper(settings: NumberSettings, date = todayLabel()): PrepareStamper {
    return async (doc: PDFDocument, fileName: string, offset: number) => {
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
            marksFor: ({ index, pageCount, view, page }) => {
                const order = orderOf(pageCount);
                const position = order.get(index);
                if (position === undefined) return [];
                const marks: TextMark[] = [];
                const blank = settings.skipBlank && isBlankPage(page);
                const batesOffset = settings.batesContinue ? offset : 0;
                spotTexts(settings, position, order.size, file, date, { blank, batesOffset }).forEach((text, spot) => {
                    const { width, height } = measureText(font, text, settings.size);
                    marks.push({
                        kind: 'text',
                        role: spot.startsWith('top') ? 'Header' : 'Footer',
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
            finish: (target) => {
                const style = labelStyleFor(settings);
                const pageCount = target.getPageCount();
                const order = orderOf(pageCount);
                if (!style || order.size === 0) return;
                writePageLabels(target, pageLabelsFor(style, settings.start, order, pageCount, readPageLabels(target)));
            },
            carry: (pageCount) => (settings.bates && settings.batesContinue ? orderOf(pageCount).size : 0),
        };
    };
}
