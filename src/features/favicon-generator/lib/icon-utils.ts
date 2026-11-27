
import { FaviconSettings } from '../types';

export type IconGroup = 'core' | 'apple' | 'android';

export const FAVICON_SIZES: { name: string; size: number; group: IconGroup }[] = [
    { name: 'favicon-16x16.png', size: 16, group: 'core' },
    { name: 'favicon-32x32.png', size: 32, group: 'core' },
    { name: 'apple-touch-icon.png', size: 180, group: 'apple' },
    { name: 'android-chrome-192x192.png', size: 192, group: 'android' },
    { name: 'android-chrome-512x512.png', size: 512, group: 'android' },
];

/** Sizes packed into favicon.ico */
export const ICO_SIZES = [16, 32, 48];

/**
 * Renders the image centered (aspect preserved) on a square canvas with optional
 * padding, rounded corners and background.
 */
export async function processIcon(
    originalImage: HTMLImageElement,
    size: number,
    settings: FaviconSettings,
    forceOpaque = false
): Promise<Blob> {
    const canvas = document.createElement('canvas');
    canvas.width = size;
    canvas.height = size;
    const ctx = canvas.getContext('2d');
    if (!ctx) throw new Error('Could not get canvas context');
    ctx.imageSmoothingQuality = 'high';

    // Clip the whole icon to the rounded shape
    if (settings.borderRadius > 0) {
        ctx.beginPath();
        ctx.roundRect(0, 0, size, size, (settings.borderRadius / 100) * size);
        ctx.clip();
    }

    // iOS renders transparent touch icons on black, so those get a white fallback
    const background = settings.backgroundColor !== 'transparent'
        ? settings.backgroundColor
        : forceOpaque ? '#ffffff' : null;
    if (background) {
        ctx.fillStyle = background;
        ctx.fillRect(0, 0, size, size);
    }

    // Fit inside the padded box without stretching (SVGs without intrinsic size report 0)
    const box = size - 2 * (settings.padding / 100) * size;
    const w = originalImage.naturalWidth || 1;
    const h = originalImage.naturalHeight || 1;
    const scale = box / Math.max(w, h);
    const dw = w * scale;
    const dh = h * scale;
    ctx.drawImage(originalImage, (size - dw) / 2, (size - dh) / 2, dw, dh);

    return new Promise((resolve, reject) => {
        canvas.toBlob((blob) => {
            if (blob) resolve(blob);
            else reject(new Error('Failed to create blob'));
        }, 'image/png');
    });
}

/**
 * Multi-size ICO encoder. Each entry stores a PNG, which every browser and Windows Vista+ accept.
 */
export async function createIco(images: { size: number; png: Blob }[]): Promise<Blob> {
    const datas = await Promise.all(images.map(async (i) => new Uint8Array(await i.png.arrayBuffer())));
    const headerSize = 6 + 16 * images.length;
    const total = headerSize + datas.reduce((sum, d) => sum + d.length, 0);
    const buffer = new ArrayBuffer(total);
    const view = new DataView(buffer);
    const bytes = new Uint8Array(buffer);

    // ICONDIR
    view.setUint16(0, 0, true); // Reserved
    view.setUint16(2, 1, true); // Type: icon
    view.setUint16(4, images.length, true);

    let offset = headerSize;
    images.forEach(({ size }, i) => {
        const entry = 6 + 16 * i;
        view.setUint8(entry, size >= 256 ? 0 : size); // Width (0 = 256)
        view.setUint8(entry + 1, size >= 256 ? 0 : size); // Height
        view.setUint8(entry + 2, 0); // Palette colors
        view.setUint8(entry + 3, 0); // Reserved
        view.setUint16(entry + 4, 1, true); // Planes
        view.setUint16(entry + 6, 32, true); // Bits per pixel
        view.setUint32(entry + 8, datas[i].length, true); // Data size
        view.setUint32(entry + 12, offset, true); // Data offset
        bytes.set(datas[i], offset);
        offset += datas[i].length;
    });

    return new Blob([buffer], { type: 'image/x-icon' });
}
