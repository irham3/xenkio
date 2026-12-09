/** Width in pixels pages are rendered at to be checked for ink. */
export const BLANK_CHECK_WIDTH = 160;

/** A page counts as blank when less than this share of its pixels carries ink (0.1%). */
export const BLANK_INK_THRESHOLD = 0.001;

/** How much darker than the paper a pixel has to be to count as ink, on a 0 to 255 scale. */
const INK_CONTRAST = 48;

/**
 * Share of pixels (0 to 1) noticeably darker than the paper. The paper tone is the median
 * brightness, so grey or yellowed scans of empty pages still read as blank. Transparent
 * pixels are treated as white paper.
 */
export function inkCoverage(rgba: Uint8ClampedArray): number {
    const total = Math.floor(rgba.length / 4);
    if (total === 0) return 0;
    const histogram = new Uint32Array(256);
    const levels = new Uint8Array(total);
    for (let i = 0; i < total; i++) {
        const o = i * 4;
        const luma = 0.2126 * rgba[o] + 0.7152 * rgba[o + 1] + 0.0722 * rgba[o + 2];
        const alpha = rgba[o + 3] / 255;
        const level = Math.round(255 - alpha * (255 - luma));
        levels[i] = level;
        histogram[level]++;
    }

    let paper = 255;
    for (let level = 0, seen = 0; level < 256; level++) {
        seen += histogram[level];
        if (seen * 2 >= total) {
            paper = level;
            break;
        }
    }

    const cutoff = paper - INK_CONTRAST;
    let ink = 0;
    for (let i = 0; i < total; i++) if (levels[i] < cutoff) ink++;
    return ink / total;
}

export function isBlank(coverage: number, threshold = BLANK_INK_THRESHOLD): boolean {
    return coverage < threshold;
}
