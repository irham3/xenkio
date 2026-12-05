import type { TextRun } from '../types';
import { runArea } from './runs';

/** One hit of a search, as the part of the page it covers (view-space points). */
export interface FindMatch {
    pageKey: number;
    x: number;
    y: number;
    width: number;
    height: number;
}

/** Every case-insensitive occurrence of `query` in the lines of one page. */
export function findInRuns(runs: TextRun[], query: string, pageKey: number): FindMatch[] {
    const needle = query.toLowerCase();
    if (!needle.trim()) return [];
    const found: FindMatch[] = [];
    for (const run of runs) {
        const text = run.text.toLowerCase();
        const area = runArea(run);
        // Characters are taken as evenly wide, which is close enough to outline a hit.
        for (let at = text.indexOf(needle); at !== -1; at = text.indexOf(needle, at + needle.length)) {
            found.push({
                pageKey,
                x: area.x + (area.width * at) / text.length,
                y: area.y,
                width: (area.width * needle.length) / text.length,
                height: area.height,
            });
        }
    }
    return found;
}
