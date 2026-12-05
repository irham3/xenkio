export interface Sample {
    /** Page colour around the text. */
    background: string;
    /** The colour furthest from the background inside the text area. */
    ink: string;
}

const hex = (r: number, g: number, b: number) => '#' + [r, g, b].map((v) => v.toString(16).padStart(2, '0')).join('');

/**
 * Reads the rendered page to guess the colours of one run, because pdf.js does not report them.
 * `area` is in view-space points; the canvas covers the whole page.
 */
export function sampleColors(
    canvas: HTMLCanvasElement,
    page: { width: number },
    area: { x: number; y: number; width: number; height: number },
): Sample {
    const fallback = { background: '#ffffff', ink: '#000000' };
    const ctx = canvas.getContext('2d', { willReadFrequently: true });
    if (!ctx || canvas.width === 0) return fallback;

    const scale = canvas.width / page.width;
    const pad = 2;
    const left = Math.max(0, Math.floor((area.x - pad) * scale));
    const top = Math.max(0, Math.floor((area.y - pad) * scale));
    const right = Math.min(canvas.width, Math.ceil((area.x + area.width + pad) * scale));
    const bottom = Math.min(canvas.height, Math.ceil((area.y + area.height + pad) * scale));
    if (right <= left || bottom <= top) return fallback;
    const { data, width } = ctx.getImageData(left, top, right - left, bottom - top);

    // The page colour is the most common colour on the rim of the area.
    const rim = Math.max(1, Math.round(pad * scale));
    const counts = new Map<number, number>();
    const rows = (bottom - top);
    for (let y = 0; y < rows; y++) {
        for (let x = 0; x < width; x++) {
            if (x >= rim && x < width - rim && y >= rim && y < rows - rim) continue;
            const i = (y * width + x) * 4;
            const key = (data[i] << 16) | (data[i + 1] << 8) | data[i + 2];
            counts.set(key, (counts.get(key) ?? 0) + 1);
        }
    }
    let bg = 0xffffff;
    let best = 0;
    for (const [key, count] of counts) if (count > best) [bg, best] = [key, count];
    const [br, bgc, bb] = [bg >> 16, (bg >> 8) & 255, bg & 255];

    let ink = [0, 0, 0];
    let far = 0;
    for (let i = 0; i < data.length; i += 4) {
        const d = Math.abs(data[i] - br) + Math.abs(data[i + 1] - bgc) + Math.abs(data[i + 2] - bb);
        if (d > far) [far, ink] = [d, [data[i], data[i + 1], data[i + 2]]];
    }
    return { background: hex(br, bgc, bb), ink: far < 60 ? hex(0, 0, 0) : hex(ink[0], ink[1], ink[2]) };
}
