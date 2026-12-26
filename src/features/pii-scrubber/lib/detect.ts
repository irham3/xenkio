import { matchPreset, matchTerm, type PresetId, type TextMatch } from '@/features/redact-pdf/lib/patterns';

export type Kind = 'name' | 'email' | 'phone' | 'card' | 'iban' | 'nik' | 'npwp' | 'term';

export const KIND_LABELS: Record<Kind, string> = {
    name: 'Name',
    email: 'Email',
    phone: 'Phone',
    card: 'Card number',
    iban: 'IBAN',
    nik: 'NIK',
    npwp: 'NPWP',
    term: 'Your words',
};

export interface Span extends TextMatch {
    kind: Kind;
}

// Where two rules match the same characters, the one with the stricter check comes first and names the kind.
const PATTERN_KINDS = ['email', 'iban', 'nik', 'card', 'npwp', 'phone'] as const satisfies readonly PresetId[];

/**
 * Spans in order of appearance, with overlapping ones joined so that no part of either stays readable.
 * A joined span takes the kind of its longest part, or of the one listed first when they are equally long.
 */
export function joinOverlaps(text: string, spans: Span[]): Span[] {
    const joined: (Span & { longest: number })[] = [];
    for (const span of [...spans].sort((a, b) => a.start - b.start)) {
        const length = span.end - span.start;
        const last = joined.at(-1);
        if (!last || span.start >= last.end) {
            joined.push({ ...span, longest: length });
            continue;
        }
        last.end = Math.max(last.end, span.end);
        if (length > last.longest) {
            last.kind = span.kind;
            last.longest = length;
        }
    }
    return joined.map(({ kind, start, end }) => ({ kind, start, end, text: text.slice(start, end) }));
}

/** What the rules find, after the words and phrases the person listed themselves. */
export const findPatterns = (text: string, terms: string[] = []): Span[] =>
    joinOverlaps(text, [
        ...terms.flatMap((term) => matchTerm(text, term, true).map((match): Span => ({ ...match, kind: 'term' }))),
        ...PATTERN_KINDS.flatMap((kind) => matchPreset(text, kind).map((match): Span => ({ ...match, kind }))),
    ]);

/** One token from the model, `##` marking a piece that continues a word. */
export interface Token {
    word: string;
    entity: string;
    score: number;
}

const MIN_SCORE = 0.5;
const LETTER = /[\p{L}\p{N}]/u;

/**
 * The person names among the model's tokens. The model reports no positions, so every token, names or
 * not, is found in `text` in turn. A tagged piece of a word takes the whole word with it.
 */
export function namesFromTokens(text: string, tokens: Token[]): Span[] {
    const names: { start: number; end: number }[] = [];
    let cursor = 0;
    for (const token of tokens) {
        const piece = token.word.replace(/^##/, '');
        const at = text.indexOf(piece, cursor);
        if (at < 0) continue;
        cursor = at + piece.length;
        if (!token.entity.endsWith('PER') || token.score < MIN_SCORE) continue;
        let start = at;
        let end = cursor;
        while (start > 0 && LETTER.test(text[start - 1])) start--;
        while (end < text.length && LETTER.test(text[end])) end++;
        const last = names.at(-1);
        // "Siti Rahma", "J. K. Rowling" and "Anne-Marie" are one name each.
        if (last && /^[ .'’-]{0,2}$/.test(text.slice(last.end, Math.max(last.end, start)))) {
            last.end = Math.max(last.end, end);
        } else {
            names.push({ start, end });
        }
    }
    return names
        .filter(({ start, end }) => end - start > 1)
        .map(({ start, end }) => ({ start, end, text: text.slice(start, end), kind: 'name' }));
}

/** The model reads a few hundred words at once, so long text goes in pieces cut at line or word ends. */
export function chunks(text: string, limit = 900): { text: string; offset: number }[] {
    const pieces: { text: string; offset: number }[] = [];
    let offset = 0;
    while (offset < text.length) {
        let end = Math.min(text.length, offset + limit);
        if (end < text.length) {
            const cut = Math.max(text.lastIndexOf('\n', end), text.lastIndexOf(' ', end));
            if (cut > offset) end = cut + 1;
        }
        pieces.push({ text: text.slice(offset, end), offset });
        offset = end;
    }
    return pieces;
}

/** `text` with each span replaced by its kind in brackets. */
export function redactText(text: string, spans: Span[]): string {
    let result = '';
    let from = 0;
    for (const span of [...spans].sort((a, b) => a.start - b.start)) {
        result += `${text.slice(from, span.start)}[${KIND_LABELS[span.kind].toUpperCase()}]`;
        from = span.end;
    }
    return result + text.slice(from);
}

/** Spans of lines joined with newlines, given back to the line each one is on. */
export function spansByLine(lines: string[], spans: Span[]): Span[][] {
    let offset = 0;
    return lines.map((line) => {
        const from = offset;
        offset += line.length + 1;
        return spans
            .filter((span) => span.start < from + line.length && span.end > from)
            .map((span) => {
                const start = Math.max(0, span.start - from);
                const end = Math.min(line.length, span.end - from);
                return { ...span, start, end, text: line.slice(start, end) };
            });
    });
}
