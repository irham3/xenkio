import type { SegmentType } from '../types';

export const FONT_FAMILIES: Record<string, string> = {
    sans: 'ui-sans-serif, system-ui, sans-serif',
    serif: 'ui-serif, Georgia, serif',
    mono: 'ui-monospace, "Cascadia Code", monospace',
};

/**
 * Common abbreviations that should NOT trigger a sentence split.
 * Pattern: word followed by a dot that is NOT end of sentence.
 */
const ABBREVIATIONS =
    /\b(Dr|Mr|Mrs|Ms|Prof|Sr|Jr|vs|etc|i\.e|e\.g|fig|vol|no|pp|ed|rev|approx|dept|est|inc|ltd|corp|avg|max|min|sq|ft|km|cm|mm|kg|lb|oz|mph|rpm)\./gi;

// Private-use characters stand in for dots and marks that must not end a sentence, so the
// user's own ellipses and full-width punctuation come through unchanged.
const PLACEHOLDERS: Record<string, string> = { '.': '', '!': '', '?': '' };

function protectPunctuation(text: string): string {
    return text
        .replace(ABBREVIATIONS, (match) => match.slice(0, -1) + PLACEHOLDERS['.'])
        .replace(/\.{2,}|!{2,}|\?{2,}/g, (run) => PLACEHOLDERS[run[0]].repeat(run.length));
}

function restorePunctuation(text: string): string {
    return text.replace(//g, '.').replace(//g, '!').replace(//g, '?');
}

const splitSentences = (text: string) => text.split(/(?<=[.!?])\s+/);

/** Split long text by words respecting a max character width. */
function splitByWordWrap(text: string, maxLen: number): string[] {
    if (text.length <= maxLen) return [text];
    const words = text.split(' ');
    const chunks: string[] = [];
    let current = '';
    for (const word of words) {
        if (current && (current + ' ' + word).length > maxLen) {
            chunks.push(current.trim());
            current = word;
        } else {
            current = current ? current + ' ' + word : word;
        }
    }
    if (current) chunks.push(current.trim());
    return chunks.filter(Boolean);
}

export function splitIntoSegments(script: string, segmentType: SegmentType): string[] {
    if (!script.trim()) return [];

    switch (segmentType) {
        case 'paragraph':
            return script
                .split(/\n\s*\n/)
                .map((s) => s.trim())
                .filter(Boolean);

        case 'sentence':
            return splitSentences(protectPunctuation(script))
                .map((s) => restorePunctuation(s.trim()))
                .filter(Boolean);

        case 'line':
            return script
                .split(/\n/)
                .map((s) => s.trim())
                .filter(Boolean);

        case 'smart': {
            // --- Pre-process: protect things we don't want to split on ---
            const safe = protectPunctuation(script);

            // 1. Split by structural newlines first (preserves paragraph intent)
            const blocks = safe.split(/\n+/).filter(Boolean);
            const segments: string[] = [];

            blocks.forEach((block) => {
                // 2. Split by major punctuation (sentence boundaries)
                const sentences = splitSentences(block).filter(Boolean);

                sentences.forEach((sentence) => {
                    const s = sentence.trim();
                    if (!s) return;

                    if (s.length <= 90) {
                        segments.push(s);
                    } else {
                        // 3. Split by minor punctuation (, ; : —)
                        const phrases = s.split(/(?<=[,;:—])\s+/).filter(Boolean);
                        phrases.forEach((phrase) => {
                            const p = phrase.trim();
                            if (!p) return;
                            if (p.length <= 90) {
                                segments.push(p);
                            } else {
                                // 4. Last resort: split by word wrap
                                segments.push(...splitByWordWrap(p, 90));
                            }
                        });
                    }
                });
            });

            // --- Post-process: restore all protected chars ---
            return segments.map(restorePunctuation).filter(Boolean);
        }

        default:
            return [script];
    }
}

const SPEAKING_WPM = 130;
const PX_PER_SECOND_PER_STEP = 14.4;
/** A longer frame gap means the tab was hidden or stalled; do not jump ahead in the script. */
const MAX_FRAME_MS = 100;

/** Speed 1 scrolls 14.4 px/s, speed 10 scrolls 144 px/s, on any refresh rate. */
export function pxPerSecond(scrollSpeed: number): number {
    return scrollSpeed * PX_PER_SECOND_PER_STEP;
}

export function advanceScroll(position: number, scrollSpeed: number, frameMs: number, max: number): number {
    const seconds = Math.min(Math.max(frameMs, 0), MAX_FRAME_MS) / 1000;
    return Math.min(max, position + pxPerSecond(scrollSpeed) * seconds);
}

export function formatDuration(totalSeconds: number): string {
    const seconds = Math.max(0, Math.round(totalSeconds));
    const m = Math.floor(seconds / 60);
    const s = seconds % 60;
    if (m === 0) return `${s}s`;
    if (s === 0) return `${m}m`;
    return `${m}m ${s}s`;
}

/** Time to say the script aloud at an average presenting pace. */
export function estimateSpeakingTime(script: string): string {
    const wordCount = script.trim().split(/\s+/).filter(Boolean).length;
    return `~${formatDuration((wordCount / SPEAKING_WPM) * 60)} at ${SPEAKING_WPM} words per minute`;
}
