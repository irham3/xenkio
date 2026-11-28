import jsQR from 'jsqr';

const PNG_EXPORT_SIZE = 2048;

/**
 * Reads the module matrix from a qrcode.react <QRCodeSVG marginSize={0}> element.
 * Its viewBox is `0 0 N N` and the foreground path is a list of `M{x} {y}h{len}` runs,
 * so the matrix is exact (no pixel sampling).
 */
export function readQrMatrix(svg: SVGSVGElement | null): boolean[][] | null {
    if (!svg) return null;
    const size = svg.viewBox.baseVal.width;
    const fgPath = svg.querySelectorAll('path')[1]?.getAttribute('d');
    if (!size || fgPath == null) return null;

    const matrix = Array.from({ length: size }, () => new Array<boolean>(size).fill(false));
    for (const [, x, y, len] of fgPath.matchAll(/M(\d+)[ ,](\d+)\s*h(\d+)/g)) {
        const row = matrix[Number(y)];
        if (!row) continue;
        row.fill(true, Number(x), Number(x) + Number(len));
    }
    return matrix;
}

function svgToDataUrl(svg: SVGSVGElement): string {
    const source = new XMLSerializer().serializeToString(svg);
    return `data:image/svg+xml;charset=utf-8,${encodeURIComponent(source)}`;
}

function loadImage(src: string): Promise<HTMLImageElement> {
    return new Promise((resolve, reject) => {
        const img = new Image();
        img.onload = () => resolve(img);
        img.onerror = () => reject(new Error('Failed to render QR image'));
        img.src = src;
    });
}

function triggerDownload(href: string, fileName: string) {
    const link = document.createElement('a');
    link.href = href;
    link.download = fileName;
    document.body.appendChild(link);
    link.click();
    link.remove();
}

/** Downloads an SVG element as SVG or as a PNG rendered at PNG_EXPORT_SIZE px wide. */
export async function downloadSvgElement(svg: SVGSVGElement, format: 'png' | 'svg', baseName: string) {
    const fileName = `${baseName}-${Date.now()}.${format}`;

    if (format === 'svg') {
        const source = '<?xml version="1.0" encoding="UTF-8"?>\n' + new XMLSerializer().serializeToString(svg);
        const url = URL.createObjectURL(new Blob([source], { type: 'image/svg+xml;charset=utf-8' }));
        triggerDownload(url, fileName);
        // Revoke after the click has been handled, otherwise some browsers cancel the download.
        setTimeout(() => URL.revokeObjectURL(url), 1000);
        return;
    }

    const { width, height } = svg.viewBox.baseVal;
    const canvas = document.createElement('canvas');
    canvas.width = PNG_EXPORT_SIZE;
    canvas.height = Math.round(PNG_EXPORT_SIZE * (height / width));
    const ctx = canvas.getContext('2d');
    if (!ctx) throw new Error('Canvas is not supported');

    const img = await loadImage(svgToDataUrl(svg));
    ctx.drawImage(img, 0, 0, canvas.width, canvas.height);

    const blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, 'image/png'));
    if (!blob) throw new Error('Failed to encode PNG');
    const url = URL.createObjectURL(blob);
    triggerDownload(url, fileName);
    setTimeout(() => URL.revokeObjectURL(url), 1000);
}

/** Renders the SVG with a quiet zone and checks that jsQR can decode it. */
export async function isSvgScannable(svg: SVGSVGElement, quietZoneColor: string): Promise<boolean> {
    const { width, height } = svg.viewBox.baseVal;
    const pad = 40;
    const canvas = document.createElement('canvas');
    canvas.width = width + pad * 2;
    canvas.height = height + pad * 2;
    const ctx = canvas.getContext('2d', { willReadFrequently: true });
    if (!ctx) return false;

    const img = await loadImage(svgToDataUrl(svg));
    ctx.fillStyle = quietZoneColor;
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.drawImage(img, pad, pad, width, height);

    const { data } = ctx.getImageData(0, 0, canvas.width, canvas.height);
    return jsQR(data, canvas.width, canvas.height) !== null;
}
