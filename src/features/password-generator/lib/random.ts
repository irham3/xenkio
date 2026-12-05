/** Uniform integer in [0, max) from the platform CSPRNG, without modulo bias. */
export function randomInt(max: number): number {
    const limit = Math.floor(0x1_0000_0000 / max) * max;
    const buffer = new Uint32Array(1);
    do {
        crypto.getRandomValues(buffer);
    } while (buffer[0] >= limit);
    return buffer[0] % max;
}
