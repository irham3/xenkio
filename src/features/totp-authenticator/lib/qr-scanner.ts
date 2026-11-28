import jsQR from 'jsqr';
import { parseOtpauthUri } from './export-import';
import type { AccountForm } from '../types';

// jsQR is slow and often misses codes in full-resolution camera photos.
const SCAN_SIZES = [1600, 800];

export async function scanQrFromFile(file: File): Promise<AccountForm> {
    const url = URL.createObjectURL(file);
    try {
        const image = new Image();
        image.src = url;
        await image.decode().catch(() => {
            throw new Error('Failed to load image');
        });

        const canvas = document.createElement('canvas');
        const context = canvas.getContext('2d', { willReadFrequently: true });
        if (!context) throw new Error('Could not create canvas context');

        const longestSide = Math.max(image.naturalWidth, image.naturalHeight);
        for (const size of SCAN_SIZES) {
            const scale = Math.min(1, size / longestSide);
            // A white margin gives transparent and tightly cropped codes the contrast and quiet zone they need.
            const margin = 32;
            canvas.width = Math.max(1, Math.round(image.naturalWidth * scale)) + margin * 2;
            canvas.height = Math.max(1, Math.round(image.naturalHeight * scale)) + margin * 2;
            context.fillStyle = '#fff';
            context.fillRect(0, 0, canvas.width, canvas.height);
            context.drawImage(image, margin, margin, canvas.width - margin * 2, canvas.height - margin * 2);
            const { data, width, height } = context.getImageData(0, 0, canvas.width, canvas.height);
            const code = jsQR(data, width, height);
            if (code) return parseOtpauthUri(code.data);
        }
        throw new Error('No QR code found in the image');
    } finally {
        URL.revokeObjectURL(url);
    }
}
