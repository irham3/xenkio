export const MIN_QUALITY = 0.2;
export const MAX_QUALITY = 0.95;
export const MAX_PASSES = 6;
/** Longest image side choices, largest first; Infinity keeps the original size. */
export const SIDE_STEPS = [Infinity, 3000, 2000, 1400, 1000];

export interface Attempt {
    quality: number;
    maxSide: number;
}

export interface TargetOutcome extends Attempt {
    bytes: number;
    reached: boolean;
}

/**
 * Looks for the best output at or under `targetBytes` in at most MAX_PASSES runs.
 * First the lowest quality is tried, stepping the image size down only while even that is too big;
 * then quality is searched between the floor and the ceiling at the size that fit.
 * `run` returns the output size and must not grow when quality or size shrink.
 */
export async function planTargetSteps(
    targetBytes: number,
    start: Attempt,
    run: (attempt: Attempt) => Promise<number>,
    sides: number[] = SIDE_STEPS.filter((side) => side <= start.maxSide),
): Promise<TargetOutcome> {
    let passes = 0;
    let smallest: TargetOutcome | null = null;
    const attempt = async (next: Attempt): Promise<TargetOutcome> => {
        passes++;
        const outcome = { ...next, bytes: await run(next), reached: false };
        outcome.reached = outcome.bytes <= targetBytes;
        if (!smallest || outcome.bytes < smallest.bytes) smallest = outcome;
        return outcome;
    };

    let fit: TargetOutcome | null = null;
    for (const maxSide of sides) {
        if (passes >= MAX_PASSES) break;
        const tried = await attempt({ quality: MIN_QUALITY, maxSide });
        if (tried.reached) {
            fit = tried;
            break;
        }
    }
    if (!fit) return { ...((smallest as TargetOutcome | null) ?? { ...start, bytes: Infinity }), reached: false };

    let lo = MIN_QUALITY;
    let hi = MAX_QUALITY;
    while (passes < MAX_PASSES && hi - lo > 0.03) {
        const quality = Math.round(((lo + hi) / 2) * 100) / 100;
        const tried = await attempt({ quality, maxSide: fit.maxSide });
        if (tried.reached) {
            fit = tried;
            lo = quality;
        } else {
            hi = quality;
        }
    }
    return fit;
}
