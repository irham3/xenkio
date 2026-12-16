import type { Rect } from '@/features/redact-pdf/lib/geometry';
import type { Opened, Sheet } from './sheets';

/** The page as pixels with the boxes painted into them, so nothing is left underneath. */
async function burn(sheet: Sheet, boxes: Rect[], type: string): Promise<Blob> {
    const canvas = document.createElement('canvas');
    const scale = sheet.exportScale;
    try {
        await sheet.draw(canvas, scale);
        const context = canvas.getContext('2d');
        if (!context) throw new Error('The browser could not draw the page.');
        context.fillStyle = '#000';
        for (const box of boxes) {
            context.fillRect(box.x * scale, box.y * scale, box.width * scale, box.height * scale);
        }
        const blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, type, 0.92));
        if (!blob) throw new Error('The browser could not save the page.');
        return blob;
    } finally {
        canvas.width = 0;
        canvas.height = 0;
    }
}

/**
 * A new PDF of page pictures, or a new PNG. Neither carries anything over from the original: no text
 * layer, metadata, attachments or EXIF.
 */
export async function exportRedacted(opened: Opened, boxes: Rect[][]): Promise<Blob> {
    if (!opened.isPdf) return burn(opened.sheets[0], boxes[0], 'image/png');
    const { PDFDocument } = await import('pdf-lib');
    const out = await PDFDocument.create({ updateMetadata: false });
    for (const [index, sheet] of opened.sheets.entries()) {
        const picture = await burn(sheet, boxes[index], 'image/jpeg');
        const image = await out.embedJpg(await picture.arrayBuffer());
        out.addPage([sheet.width, sheet.height]).drawImage(image, {
            x: 0,
            y: 0,
            width: sheet.width,
            height: sheet.height,
        });
    }
    return new Blob([(await out.save()) as BlobPart], { type: 'application/pdf' });
}
