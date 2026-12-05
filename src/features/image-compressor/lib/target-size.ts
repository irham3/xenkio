export const MIN_QUALITY = 0.1;
export const MAX_QUALITY = 1;
export const MAX_ENCODES = 7;

export interface TargetResult {
    quality: number;
    bytes: number;
    /** False when even the lowest quality is over the target; the lowest-quality result is returned. */
    reached: boolean;
}

/**
 * Finds the highest quality whose output fits `targetBytes`, in at most MAX_ENCODES encodes.
 * `encode` returns the output size for a quality and must grow (or stay equal) as quality grows.
 */
export async function findQualityForTarget(
    encode: (quality: number) => Promise<number>,
    targetBytes: number,
): Promise<TargetResult> {
    const lowest = await encode(MIN_QUALITY);
    if (lowest > targetBytes) return { quality: MIN_QUALITY, bytes: lowest, reached: false };

    let best: TargetResult = { quality: MIN_QUALITY, bytes: lowest, reached: true };
    let lo = MIN_QUALITY;
    let hi = MAX_QUALITY;
    for (let calls = 1; calls < MAX_ENCODES; calls++) {
        const mid = Math.round(((lo + hi) / 2) * 100) / 100;
        if (mid <= lo || mid >= hi) break;
        const bytes = await encode(mid);
        if (bytes <= targetBytes) {
            best = { quality: mid, bytes, reached: true };
            lo = mid;
        } else {
            hi = mid;
        }
    }
    return best;
}
