import { MAX_SIZE, MIN_SIZE, isCustom } from './text';
import type { TextAlign, TextFormat, TextItem } from '../types';

export type TextCommand =
    | 'bold'
    | 'italic'
    | 'underline'
    | 'strike'
    | 'align-left'
    | 'align-center'
    | 'align-right'
    | 'size-up'
    | 'size-down'
    | 'size-up-1'
    | 'size-down-1'
    | 'superscript'
    | 'subscript'
    | 'bullets'
    | 'numbers'
    | 'upper'
    | 'cycle-case'
    | 'single-spacing'
    | 'one-half-spacing'
    | 'double-spacing'
    | 'clear';

interface KeyLike {
    key: string;
    code: string;
    ctrlKey: boolean;
    metaKey: boolean;
    shiftKey: boolean;
    altKey: boolean;
}

/** Sizes Word steps through with its grow and shrink font buttons. */
const SIZE_STEPS = [8, 9, 10, 11, 12, 14, 16, 18, 20, 22, 24, 26, 28, 36, 48, 72, 96, 120];

/** The Word and Google Docs shortcuts for formatting text, or null when the key is not one of them. */
export function textShortcut(e: KeyLike): TextCommand | null {
    if (!(e.ctrlKey || e.metaKey) || e.altKey) return null;
    const key = e.key.toLowerCase();
    if (e.shiftKey) {
        if (key === 'x') return 'strike';
        if (key === 'l') return 'bullets';
        if (key === 'a') return 'upper';
        if (e.code === 'Period') return 'size-up';
        if (e.code === 'Comma') return 'size-down';
        if (e.code === 'Equal') return 'superscript';
        if (key === '7') return 'numbers';
        return null;
    }
    if (key === 'b') return 'bold';
    if (key === 'i') return 'italic';
    if (key === 'u') return 'underline';
    if (key === 'l') return 'align-left';
    if (key === 'e') return 'align-center';
    if (key === 'r') return 'align-right';
    if (e.code === 'BracketRight') return 'size-up-1';
    if (e.code === 'BracketLeft') return 'size-down-1';
    if (e.code === 'Equal' && key === '=') return 'subscript';
    if (key === ' ') return 'clear';
    if (key === '1') return 'single-spacing';
    if (key === '5') return 'one-half-spacing';
    if (key === '2') return 'double-spacing';
    return null;
}

const BULLET = '• ';
const NUMBER = /^\d+\.\s/;

const nonEmpty = (lines: string[]) => lines.filter((line) => line.trim() !== '');
const isBulleted = (text: string) => nonEmpty(text.split('\n')).every((line) => line.startsWith(BULLET));
const isNumbered = (text: string) => nonEmpty(text.split('\n')).every((line) => NUMBER.test(line));
const stripMarker = (line: string) => (line.startsWith(BULLET) ? line.slice(BULLET.length) : line.replace(NUMBER, ''));

export const hasBullets = (text: string) => text.trim() !== '' && isBulleted(text);
export const hasNumbers = (text: string) => text.trim() !== '' && isNumbered(text);

function relist(text: string, kind: 'bullets' | 'numbers' | 'none') {
    let n = 0;
    return text
        .split('\n')
        .map((line) => {
            if (!line.trim()) return line;
            const bare = stripMarker(line);
            if (kind === 'none') return bare;
            return kind === 'bullets' ? `${BULLET}${bare}` : `${++n}. ${bare}`;
        })
        .join('\n');
}

const titleCase = (text: string) =>
    text.replace(/\p{L}[\p{L}'’]*/gu, (w) => w[0].toUpperCase() + w.slice(1).toLowerCase());

/** Word's Shift+F3: UPPERCASE, then lowercase, then Title Case, then back to UPPERCASE. */
export function cycleCase(text: string) {
    if (text === text.toUpperCase() && text !== text.toLowerCase()) return text.toLowerCase();
    if (text === text.toLowerCase()) return titleCase(text);
    return text.toUpperCase();
}

const nextSize = (size: number, direction: 1 | -1) => {
    const rounded = Math.round(size * 10) / 10;
    const step =
        direction === 1 ? SIZE_STEPS.find((s) => s > rounded) : [...SIZE_STEPS].reverse().find((s) => s < rounded);
    return Math.min(MAX_SIZE, Math.max(MIN_SIZE, step ?? rounded));
};

const align = (value: TextAlign): TextFormat => ({ align: value === 'left' ? undefined : value });

/** The change one command makes to one text item. Empty when the command does not apply, for example bold on an added font. */
export function commandPatch(item: TextItem, command: TextCommand): TextFormat {
    switch (command) {
        case 'bold':
            return isCustom(item.family) ? {} : { bold: !item.bold };
        case 'italic':
            return isCustom(item.family) ? {} : { italic: !item.italic };
        case 'underline':
            return { underline: !item.underline };
        case 'strike':
            return { strike: !item.strike };
        case 'align-left':
        case 'align-center':
        case 'align-right':
            return align(command.slice(6) as TextAlign);
        case 'size-up':
            return { size: nextSize(item.size, 1) };
        case 'size-down':
            return { size: nextSize(item.size, -1) };
        case 'size-up-1':
            return { size: item.size + 1 };
        case 'size-down-1':
            return { size: item.size - 1 };
        case 'superscript':
            return { script: item.script === 'super' ? undefined : 'super' };
        case 'subscript':
            return { script: item.script === 'sub' ? undefined : 'sub' };
        case 'bullets':
            return { text: relist(item.text, isBulleted(item.text) ? 'none' : 'bullets') };
        case 'numbers':
            return { text: relist(item.text, isNumbered(item.text) ? 'none' : 'numbers') };
        case 'upper':
            return { text: item.text === item.text.toUpperCase() ? item.text.toLowerCase() : item.text.toUpperCase() };
        case 'cycle-case':
            return { text: cycleCase(item.text) };
        case 'single-spacing':
            return { lineHeight: 1.2 };
        case 'one-half-spacing':
            return { lineHeight: 1.8 };
        case 'double-spacing':
            return { lineHeight: 2.4 };
        case 'clear':
            return {
                bold: false,
                italic: false,
                underline: false,
                strike: false,
                align: undefined,
                lineHeight: undefined,
                letterSpacing: undefined,
                highlight: undefined,
                script: undefined,
                opacity: undefined,
            };
    }
}
