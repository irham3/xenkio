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

// Fuzzy matching a word this short hits almost every tool, so it must be a whole word.
const SHORT_WORD = 2;

function hasWord(tool: ToolData, word: string): boolean {
    const text = [tool.title, tool.description, ...(tool.keywords ?? [])].join(' ').toLowerCase();
    return text.split(/[^a-z0-9]+/).includes(word);
}

/** Tools matching a query, best first. Word order does not matter; a tool matching more words ranks higher. */
export function searchTools(query: string, limit = 6): ToolData[] {
    const words = query
        .toLowerCase()
        .split(/\s+/)
        .filter((word) => word.length > 1 && !FILLER.has(word));
    if (words.length === 0) return [];

    const found = new Map<string, { tool: ToolData; words: number; score: number }>();
    // A whole-phrase hit ("pdf to jpg" in a tool's keywords) outranks tools that only match single words.
    const parts = words.length > 1 ? [...words, words.join(' ')] : words;
    for (const part of parts) {
        for (const { item, score = 1 } of fuse.search(part)) {
            if (part.length <= SHORT_WORD && !hasWord(item, part)) continue;
            const entry = found.get(item.slug) ?? { tool: item, words: 0, score: 0 };
            entry.words += part.includes(' ') ? 2 : 1;
            entry.score += score;
            found.set(item.slug, entry);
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
