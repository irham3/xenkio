/**
 * A canvas of exactly this size. There is no cap of our own: browsers have one, and past it a canvas
 * stays blank without an error, so the far corner is painted and read back to find out.
 */
export function createCanvas(width: number, height: number) {
    const tooBig = () => new Error(`This browser does not have the memory for a ${width} × ${height} picture.`);
    const canvas = document.createElement('canvas');
    canvas.width = width;
    canvas.height = height;
    const ctx = canvas.getContext('2d');
    if (!ctx) throw tooBig();
    try {
        ctx.fillRect(width - 1, height - 1, 1, 1);
        if (ctx.getImageData(width - 1, height - 1, 1, 1).data[3] === 0) throw tooBig();
    } catch {
        throw tooBig();
    }
    ctx.clearRect(width - 1, height - 1, 1, 1);
    return { canvas, ctx };
}
