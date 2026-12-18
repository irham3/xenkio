import { visibleReply } from '@/features/meeting-notes/lib/notes';
import type { Action } from '../constants';

export type TextLanguage = 'en' | 'id' | null;

// Common short words that are rare in the other language.
const INDONESIAN = new Set([
    'yang',
    'dan',
    'di',
    'ini',
    'itu',
    'untuk',
    'tidak',
    'dengan',
    'saya',
    'kami',
    'akan',
    'sudah',
    'ada',
    'dari',
    'ke',
    'bisa',
    'aku',
    'kamu',
    'juga',
    'karena',
]);
const ENGLISH = new Set([
    'the',
    'and',
    'is',
    'are',
    'to',
    'of',
    'for',
    'with',
    'this',
    'that',
    'we',
    'you',
    'it',
    'will',
    'have',
    'not',
    'be',
    'on',
    'can',
    'my',
]);

/** English or Indonesian by their common words, or null when neither clearly leads. */
export function guessLanguage(text: string): TextLanguage {
    let id = 0;
    let en = 0;
    for (const word of text.toLowerCase().match(/[a-z]+/g) ?? []) {
        if (INDONESIAN.has(word)) id++;
        if (ENGLISH.has(word)) en++;
    }
    if (id + en < 2) return null;
    if (id > en * 1.5) return 'id';
    if (en > id * 1.5) return 'en';
    return null;
}

const LANGUAGE_LINE: Record<'en' | 'id' | 'same', string> = {
    en: 'Write the result in English.',
    id: 'Write the result in Indonesian (Bahasa Indonesia).',
    same: 'Write the result in the same language as the text.',
};

export function buildPrompt(action: Action, text: string): string {
    return [
        action.instruction,
        'Keep every fact, name, number and date. Do not add new information.',
        LANGUAGE_LINE[guessLanguage(text) ?? 'same'],
        'Reply with the result only, with no introduction, title or explanation.',
        '',
        'Text:',
        text.trim(),
    ].join('\n');
}

/** Room for a rewrite about as long as the text, or the action's own limit. */
export function tokenBudget(action: Action, text: string): number {
    return action.maxTokens ?? Math.min(1500, Math.round(text.length / 2.5) + 80);
}

// "Here is the rewritten text:", "Berikut versi yang lebih sopan:" and the like.
const PREAMBLE = /^(?:sure|certainly|of course|here(?:'s| is| are)|berikut|tentu|baik)\b[^\n]{0,80}:\s*\n+/i;

/** The model's reply without its reasoning, a leading "Here is…" line or quotes around the whole of it. */
export function cleanReply(reply: string): string {
    // Markdown line breaks (two spaces at a line end) mean nothing in plain text.
    let text = visibleReply(reply)
        .trim()
        .replace(PREAMBLE, '')
        .replace(/[ \t]+$/gm, '');
    text = text.replace(/^```[a-z]*\n([\s\S]*?)\n```$/, '$1').trim();
    const quoted = /^["“]([\s\S]*)["”]$/.exec(text);
    if (quoted && !/["“”]/.test(quoted[1])) text = quoted[1].trim();
    return text;
}
