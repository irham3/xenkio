import { Rotation, normalizeRotation } from './board';

/** A run of text as pdf.js reports it: the string and its text matrix [a, b, c, d, e, f]. */
export interface TextRun {
    str: string;
    transform: number[];
}

/** Share of the characters that must run one way before the page counts as turned. */
export const ORIENTATION_AGREEMENT = 0.7;
/** Fewer characters than this say too little about a page. */
export const ORIENTATION_MIN_CHARACTERS = 20;
const ANGLE_TOLERANCE = 10;

/**
 * The board rotation (clockwise, like the page's own /Rotate) that makes most of a page's text
 * read left to right, or undefined when the page has too little text or no clear direction.
 * `pageRotation` is the rotation the page already has in the file.
 */
export function uprightRotation(runs: TextRun[], pageRotation: number): Rotation | undefined {
    const counts = new Map<number, number>();
    let total = 0;
    for (const { str, transform } of runs) {
        const characters = str.trim().length;
        if (characters === 0) continue;
        total += characters;
        // Text space runs counterclockwise from the x axis; snap it to a quarter turn.
        const angle = (Math.atan2(transform[1], transform[0]) * 180) / Math.PI;
        const quarter = Math.round(angle / 90) * 90;
        if (Math.abs(angle - quarter) > ANGLE_TOLERANCE) continue;
        const direction = normalizeRotation(quarter);
        counts.set(direction, (counts.get(direction) ?? 0) + characters);
    }
    if (total < ORIENTATION_MIN_CHARACTERS) return undefined;
    const [direction, count] = [...counts].reduce((best, entry) => (entry[1] > best[1] ? entry : best), [0, 0]);
    if (count / total < ORIENTATION_AGREEMENT) return undefined;
    return normalizeRotation(direction - pageRotation);
}
