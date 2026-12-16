import type { Cv, Entry } from './data';

export type Weight = 'regular' | 'bold';
export type Family = 'sans' | 'serif';

export interface Layout {
    id: string;
    label: string;
    family: Family;
    /** Body text size in points. */
    size: number;
    /** Section titles in a column of their own on the left, or above their text. */
    margin: boolean;
    /** Dates at the right edge of the heading line, or on the line of the place. */
    datesRight: boolean;
}

export const LAYOUTS: Layout[] = [
    {
        id: 'letter',
        label: 'Letter: serif, ruled headings',
        family: 'serif',
        size: 10.5,
        margin: false,
        datesRight: true,
    },
    {
        id: 'margin',
        label: 'Margin: headings down the side',
        family: 'sans',
        size: 10.5,
        margin: true,
        datesRight: false,
    },
    {
        id: 'compact',
        label: 'Compact: fits more on a page',
        family: 'sans',
        size: 9.5,
        margin: false,
        datesRight: true,
    },
];

export const PAPERS = [
    { id: 'a4', label: 'A4', width: 595.28, height: 841.89 },
    { id: 'letter', label: 'US Letter', width: 612, height: 792 },
] as const;

export type Paper = (typeof PAPERS)[number];

export type Op =
    | { kind: 'text'; text: string; x: number; y: number; size: number; weight: Weight; grey: boolean }
    | { kind: 'rule'; x: number; y: number; width: number };

export type Measure = (text: string, size: number, weight: Weight) => number;

const MARGIN = 52;
const SIDE_COLUMN = 108;
const LEADING = 1.38;

/** Breaks text to the width, splitting a word only when it is wider than a whole line. */
export function wrap(text: string, width: number, measure: (text: string) => number): string[] {
    const lines: string[] = [];
    let line = '';
    for (let word of text.split(/\s+/).filter(Boolean)) {
        const joined = line ? `${line} ${word}` : word;
        if (measure(joined) <= width) {
            line = joined;
            continue;
        }
        if (line) lines.push(line);
        while (measure(word) > width && word.length > 1) {
            let cut = word.length - 1;
            while (cut > 1 && measure(word.slice(0, cut)) > width) cut--;
            lines.push(word.slice(0, cut));
            word = word.slice(cut);
        }
        line = word;
    }
    if (line) lines.push(line);
    return lines;
}

const filled = (entry: Entry) => Object.values(entry).some((value) => value.trim() !== '');
const rows = (text: string) =>
    text
        .split('\n')
        .map((row) => row.trim())
        .filter(Boolean);

/**
 * The CV as text and lines placed on pages. `y` runs down from the top of the page, and the order of
 * the operations is the order a reader of the file meets the text.
 */
export function layOut(cv: Cv, layout: Layout, paper: Paper, measure: Measure): Op[][] {
    const pages: Op[][] = [[]];
    const base = layout.size;
    const left = MARGIN + (layout.margin ? SIDE_COLUMN : 0);
    const width = paper.width - MARGIN - left;
    let y = MARGIN;

    const page = () => pages[pages.length - 1];
    /** Starts a new page when `height` no longer fits on this one. */
    const room = (height: number) => {
        if (y + height <= paper.height - MARGIN || page().length === 0) return;
        pages.push([]);
        y = MARGIN;
    };
    const put = (text: string, x: number, size: number, weight: Weight = 'regular', grey = false) =>
        page().push({ kind: 'text', text, x, y: y + size, size, weight, grey });
    const paragraph = (
        text: string,
        { x = left, size = base, weight = 'regular' as Weight, grey = false, bullet = false } = {},
    ) => {
        const indent = bullet ? size : 0;
        const space = left + width - x - indent;
        wrap(text, space, (part) => measure(part, size, weight)).forEach((line, index) => {
            room(size * LEADING);
            if (bullet && index === 0) put('•', x, size, weight, grey);
            put(line, x + indent, size, weight, grey);
            y += size * LEADING;
        });
    };

    const nameSize = base * 2.3;
    for (const line of wrap(cv.name, paper.width - 2 * MARGIN, (part) => measure(part, nameSize, 'bold'))) {
        put(line, MARGIN, nameSize, 'bold');
        y += nameSize * 1.2;
    }
    const contact = [cv.email, cv.phone, cv.location, ...rows(cv.links)].filter((part) => part.trim()).join('  |  ');
    for (const [text, size, grey] of [
        [cv.headline, base * 1.2, false],
        [contact, base, true],
    ] as const) {
        for (const line of wrap(text, paper.width - 2 * MARGIN, (part) => measure(part, size, 'regular'))) {
            put(line, MARGIN, size, 'regular', grey);
            y += size * LEADING;
        }
    }

    const section = (title: string, body: () => void) => {
        y += base * 1.3;
        // A heading is not left alone at the foot of a page.
        room(base * LEADING * 4);
        if (layout.margin) {
            const lines = wrap(title, SIDE_COLUMN - 12, (part) => measure(part, base, 'bold'));
            const top = y;
            for (const line of lines) {
                put(line, MARGIN, base, 'bold');
                y += base * LEADING;
            }
            const under = y;
            const startPage = pages.length;
            y = top;
            body();
            // A short section still clears its own heading.
            if (pages.length === startPage) y = Math.max(y, under);
        } else {
            put(title, MARGIN, base * 1.15, 'bold');
            y += base * 1.15 * LEADING;
            page().push({ kind: 'rule', x: MARGIN, y: y + 1, width: paper.width - 2 * MARGIN });
            y += 7;
            body();
        }
    };

    const entries = (list: Entry[]) =>
        list.filter(filled).forEach((entry, index) => {
            if (index > 0) y += base * 0.6;
            room(base * LEADING * 3);
            const dates = layout.datesRight ? entry.dates.trim() : '';
            const datesWidth = dates ? measure(dates, base, 'regular') : 0;
            const headingLines = wrap(entry.heading, width - (dates ? datesWidth + 12 : 0), (part) =>
                measure(part, base, 'bold'),
            );
            headingLines.forEach((line, i) => {
                put(line, left, base, 'bold');
                if (i === 0 && dates) put(dates, left + width - datesWidth, base, 'regular', true);
                y += base * LEADING;
            });
            if (dates && headingLines.length === 0) {
                put(dates, left + width - datesWidth, base, 'regular', true);
                y += base * LEADING;
            }
            const second = [entry.place, layout.datesRight ? '' : entry.dates].filter((part) => part.trim());
            paragraph(second.join('  |  '), { grey: true });
            for (const point of rows(entry.details)) paragraph(point, { bullet: true });
        });

    if (cv.summary.trim()) section('Profile', () => rows(cv.summary).forEach((row) => paragraph(row)));
    if (cv.experience.some(filled)) section('Experience', () => entries(cv.experience));
    if (cv.education.some(filled)) section('Education', () => entries(cv.education));
    if (cv.skills.trim()) section('Skills', () => rows(cv.skills).forEach((row) => paragraph(row)));
    for (const extra of cv.sections) {
        if (extra.text.trim())
            section(extra.heading.trim() || 'More', () => rows(extra.text).forEach((r) => paragraph(r)));
    }
    return pages;
}
