import type { Point } from '@/lib/face-landmarks/mesh';

export function usablePrediction(
    input: Float32Array,
    output: Float32Array,
    inputSide: number,
    outputSide: number,
    eyes: readonly Point[],
): boolean {
    const outputPlane = outputSide * outputSide;
    if (output.length !== outputPlane * 3 || !output.every(Number.isFinite)) return false;

    const inputPlane = inputSide * inputSide;
    const brightness = (channels: Float32Array, plane: number, at: number) =>
        (channels[at] + channels[plane + at] + channels[plane * 2 + at]) / 3;

    // A failed backend can produce nearly black eye patches without throwing.
    const radius = Math.max(1, Math.round(inputSide * 0.02));
    for (const eye of eyes) {
        let visible = 0;
        let blackened = 0;
        const cx = Math.floor(eye.x * inputSide);
        const cy = Math.floor(eye.y * inputSide);
        for (let y = Math.max(0, cy - radius); y <= Math.min(inputSide - 1, cy + radius); y++) {
            for (let x = Math.max(0, cx - radius); x <= Math.min(inputSide - 1, cx + radius); x++) {
                if (brightness(input, inputPlane, y * inputSide + x) < 0.18) continue;
                visible++;
                const row = Math.floor(((y + 0.5) * outputSide) / inputSide);
                const col = Math.floor(((x + 0.5) * outputSide) / inputSide);
                if (brightness(output, outputPlane, row * outputSide + col) < 0.045) blackened++;
            }
        }
        if (visible >= radius * radius && blackened / visible > 0.7) return false;
    }

    return true;
}
