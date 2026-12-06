/** Largest side we send to the model; bigger photos are shrunk first. */
export const MAX_SIDE = 4096;

/** Returns the reduced size, or null when the image already fits. */
export function fitWithin(width: number, height: number, max = MAX_SIDE): { width: number; height: number } | null {
    const longest = Math.max(width, height);
    if (longest <= max) return null;
    const scale = max / longest;
    return { width: Math.max(1, Math.round(width * scale)), height: Math.max(1, Math.round(height * scale)) };
}
