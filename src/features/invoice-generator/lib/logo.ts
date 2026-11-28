const MAX_LOGO_BYTES = 2 * 1024 * 1024;
const MAX_LOGO_EDGE = 600;

export function loadImage(src: string): Promise<HTMLImageElement> {
    return new Promise((resolve, reject) => {
        const img = new Image();
        img.onload = () => resolve(img);
        img.onerror = () => reject(new Error('This image could not be read'));
        img.src = src;
    });
}

/** Re-encodes any browser-readable image (SVG, WebP, ...) as a small PNG that jsPDF can embed. */
export async function readLogo(file: File): Promise<string> {
    if (!file.type.startsWith('image/')) throw new Error('Please choose an image file');
    if (file.size > MAX_LOGO_BYTES) throw new Error('Logo must be 2MB or smaller');

    const url = URL.createObjectURL(file);
    try {
        const img = await loadImage(url);
        // SVGs without width/height report a natural size of 0.
        const width = img.naturalWidth || 300;
        const height = img.naturalHeight || 150;
        const scale = Math.min(1, MAX_LOGO_EDGE / Math.max(width, height));
        const canvas = document.createElement('canvas');
        canvas.width = Math.max(1, Math.round(width * scale));
        canvas.height = Math.max(1, Math.round(height * scale));
        const context = canvas.getContext('2d');
        if (!context) throw new Error('This browser could not process the image');
        context.drawImage(img, 0, 0, canvas.width, canvas.height);
        return canvas.toDataURL('image/png');
    } finally {
        URL.revokeObjectURL(url);
    }
}
