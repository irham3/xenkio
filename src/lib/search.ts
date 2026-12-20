import Fuse from 'fuse.js';
import { TOOLS, type ToolData } from '@/data/tools';

// Words that carry no task meaning in English or Indonesian.
const FILLER = new Set(['to', 'a', 'the', 'and', 'for', 'my', 'of', 'ke', 'di', 'dan', 'untuk', 'yang']);

const fuse = new Fuse(TOOLS, {
    keys: [
        { name: 'title', weight: 3 },
        { name: 'keywords', weight: 2 },
        { name: 'description', weight: 1 },
    ],
    threshold: 0.3,
    ignoreLocation: true,
    includeScore: true,
});

// Fuzzy matching a word this short hits almost every tool, so it must start a word instead.
const SHORT_WORD = 2;

// A partial word with no fuzzy score yet ranks just behind close fuzzy hits; a hit inside a word ranks last.
const PREFIX_ONLY = 0.05;
const MID_WORD_PENALTY = 0.1;

const splitWords = (text: string) =>
    text
        .toLowerCase()
        .split(/[^a-z0-9]+/)
        .filter(Boolean);

const WORDS = new Map(
    TOOLS.map((tool) => [tool.slug, splitWords([tool.title, tool.description, ...(tool.keywords ?? [])].join(' '))]),
);

/** Whether one of a tool's words starts with a partial word, so "pd" or "comp" finds tools while it is typed. */
function startsAWord(tool: ToolData, part: string): boolean {
    return WORDS.get(tool.slug)?.some((word) => word.startsWith(part)) ?? false;
}

function matchPart(part: string): Map<ToolData, number> {
    const hits = new Map<ToolData, number>();
    const phrase = part.includes(' ');
    if (part.length > SHORT_WORD) {
        for (const { item, score = 1 } of fuse.search(part)) {
            hits.set(item, phrase || startsAWord(item, part) ? score : score + MID_WORD_PENALTY);
        }
    }
    if (!phrase) {
        for (const tool of TOOLS) {
            if (!hits.has(tool) && startsAWord(tool, part)) hits.set(tool, PREFIX_ONLY);
        }
    }
    return hits;
}

/** Tools matching a query, best first. Word order does not matter; a tool matching more words ranks higher. */
export function searchTools(query: string, limit = 6): ToolData[] {
    const all = query.toLowerCase().split(/\s+/).filter(Boolean);
    // The last word may be a single letter still being typed; earlier ones that short are noise.
    const words = all.filter((word, i) => (word.length > 1 || i === all.length - 1) && !FILLER.has(word));
    if (words.length === 0) return [];

    const found = new Map<string, { tool: ToolData; words: number; score: number }>();
    // A whole-phrase hit ("pdf to jpg" in a tool's keywords) outranks tools that only match single words.
    const parts = words.length > 1 ? [...words, words.join(' ')] : words;
    for (const part of parts) {
        for (const [tool, score] of matchPart(part)) {
            const entry = found.get(tool.slug) ?? { tool, words: 0, score: 0 };
            entry.words += part.includes(' ') ? 2 : 1;
            entry.score += score;
            found.set(tool.slug, entry);
        }
    }
    // Typing a tool's name must put that tool first, filler words included ("word to pdf").
    const typed = query.trim().toLowerCase();
    const named = TOOLS.find((tool) => tool.title.toLowerCase() === typed);
    const ranked = [...found.values()]
        .sort((a, b) => b.words - a.words || a.score - b.score)
        .map((entry) => entry.tool);
    return (named ? [named, ...ranked.filter((tool) => tool !== named)] : ranked).slice(0, limit);
}
