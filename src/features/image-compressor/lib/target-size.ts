export const MIN_QUALITY = 0.1;
export const MAX_QUALITY = 1;
export const MAX_ENCODES = 7;
/** Under this quality a JPEG shows blocks, so a smaller picture at better quality looks cleaner. */
export const CLEAN_QUALITY = 0.4;
/** Longest sides to fall back to, largest first, when the chosen size cannot fit the target cleanly. */
export const SIDE_STEPS = [1600, 1280, 1024, 800, 640, 480];
/** Upload forms count a KB as 1000 or 1024 bytes. Aiming at 1000 passes both. */
export const BYTES_PER_KB = 1000;

export interface TargetResult {
    quality: number;
    bytes: number;
    /** False when even the lowest quality is over the target; the lowest-quality result is returned. */
    reached: boolean;
}

export interface FitResult extends TargetResult {
    maxSide: number;
}

/**
 * Finds the highest quality whose output fits `targetBytes`, in at most MAX_ENCODES encodes.
 * `encode` returns the output size for a quality and must grow (or stay equal) as quality grows.
 */
export async function findQualityForTarget(
    encode: (quality: number) => Promise<number>,
    targetBytes: number,
    floor = MIN_QUALITY,
): Promise<TargetResult> {
    const lowest = await encode(floor);
    if (lowest > targetBytes) return { quality: floor, bytes: lowest, reached: false };

    let best: TargetResult = { quality: floor, bytes: lowest, reached: true };
    let lo = floor;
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

/**
 * Fits an image under `targetBytes`: keeps `startSide` while the quality can stay clean, then steps the
 * longest side down. Only the smallest side is allowed to drop below CLEAN_QUALITY.
 */
export async function fitTarget(
    encode: (quality: number, maxSide: number) => Promise<number>,
    targetBytes: number,
    startSide: number,
): Promise<FitResult> {
    const sides = [startSide, ...SIDE_STEPS.filter((side) => side < startSide)];
    for (const maxSide of sides) {
        const found = await findQualityForTarget((quality) => encode(quality, maxSide), targetBytes, CLEAN_QUALITY);
        if (found.reached) return { ...found, maxSide };
    }
    const maxSide = sides[sides.length - 1];
    return { ...(await findQualityForTarget((quality) => encode(quality, maxSide), targetBytes)), maxSide };
}
