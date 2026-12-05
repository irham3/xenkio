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
            const entry = found.get(item.id) ?? { tool: item, words: 0, score: 0 };
            entry.words += part.includes(' ') ? 2 : 1;
            entry.score += score;
            found.set(item.id, entry);
        }
    }
    return [...found.values()]
        .sort((a, b) => b.words - a.words || a.score - b.score)
        .slice(0, limit)
        .map((entry) => entry.tool);
}
