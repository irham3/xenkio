const megapixels = (pixels: number) => `${Math.round(pixels / 1e6)} MP`;

/** Whether this browser can really make a canvas of this size: an oversized one silently stays blank. */
export function canHoldPicture(width: number, height: number): boolean {
    try {
        const context = new OffscreenCanvas(width, height).getContext('2d');
        if (!context) return false;
        context.fillRect(width - 1, height - 1, 1, 1);
        return context.getImageData(width - 1, height - 1, 1, 1).data[3] === 255;
    } catch {
        return false;
    }
}

/** Why this output cannot be built here, with what to choose instead; null when it can. */
export function outputSizeProblem(
    out: { width: number; height: number },
    canHold: (width: number, height: number) => boolean = canHoldPicture,
): string | null {
    if (canHold(out.width, out.height)) return null;
    return `The result would be ${out.width} × ${out.height} px (${megapixels(out.width * out.height)}), more than this browser can hold in one picture. Choose 2× or Fit to width with a smaller number.`;
}
