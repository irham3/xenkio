import type { PageInfo } from '@/features/sign-pdf/placement';
import type { PageRef, TextItem } from '../types';
import { measureText } from './text';

export type NumberPosition = 'top-left' | 'top-center' | 'top-right' | 'bottom-left' | 'bottom-center' | 'bottom-right';
export type NumberFormat = 'n' | 'page-n' | 'page-n-of-m';

export interface Stamps {
    numbers: { on: boolean; position: NumberPosition; format: NumberFormat; start: number; size: number };
    watermark: { on: boolean; text: string; size: number; opacity: number; color: string };
}

export const NO_STAMPS: Stamps = {
    numbers: { on: false, position: 'bottom-center', format: 'n', start: 1, size: 10 },
    watermark: { on: false, text: 'CONFIDENTIAL', size: 64, opacity: 0.18, color: '#dc2626' },
};

export const POSITIONS: { value: NumberPosition; label: string }[] = [
    { value: 'bottom-center', label: 'Bottom centre' },
    { value: 'bottom-right', label: 'Bottom right' },
    { value: 'bottom-left', label: 'Bottom left' },
    { value: 'top-center', label: 'Top centre' },
    { value: 'top-right', label: 'Top right' },
    { value: 'top-left', label: 'Top left' },
];

export const FORMATS: { value: NumberFormat; label: string }[] = [
    { value: 'n', label: '1' },
    { value: 'page-n', label: 'Page 1' },
    { value: 'page-n-of-m', label: 'Page 1 of 10' },
];

const MARGIN = 28;
const PLAIN = { family: 'sans', bold: false, italic: false } as const;

export function numberLabel(format: NumberFormat, n: number, total: number) {
    return format === 'n' ? String(n) : format === 'page-n' ? `Page ${n}` : `Page ${n} of ${total}`;
}

/** The page numbers and watermark as text items, one set per page. `only` limits it to one page key. */
export function stampItems(
    refs: PageRef[],
    pages: Record<number, PageInfo>,
    { numbers, watermark }: Stamps,
    only?: number,
): TextItem[] {
    const items: TextItem[] = [];
    refs.forEach((ref, i) => {
        const page = pages[ref.key];
        if (!page || (only !== undefined && ref.key !== only)) return;
        const make = (
            text: string,
            size: number,
            color: string,
            opacity: number | undefined,
            at: (w: number, h: number) => { x: number; y: number },
            rotation = 0,
        ): TextItem => {
            const { width, height } = measureText(text, size, PLAIN);
            const { x, y } = at(width, height);
            return {
                id: `stamp:${ref.key}:${text}`,
                kind: 'text',
                pageIndex: ref.key,
                text,
                size,
                color,
                opacity,
                ...PLAIN,
                box: { x, y, width, height, rotation },
            };
        };
        if (watermark.on && watermark.text.trim()) {
            items.push(
                make(
                    watermark.text,
                    watermark.size,
                    watermark.color,
                    watermark.opacity,
                    (w, h) => ({
                        x: (page.width - w) / 2,
                        y: (page.height - h) / 2,
                    }),
                    315,
                ),
            );
        }
        if (numbers.on) {
            const label = numberLabel(numbers.format, numbers.start + i, refs.length);
            items.push(
                make(label, numbers.size, '#000000', undefined, (w, h) => {
                    const [row, column] = numbers.position.split('-');
                    return {
                        x:
                            column === 'left'
                                ? MARGIN
                                : column === 'right'
                                  ? page.width - MARGIN - w
                                  : (page.width - w) / 2,
                        y: row === 'top' ? MARGIN : page.height - MARGIN - h,
                    };
                }),
            );
        }
    });
    return items;
}
