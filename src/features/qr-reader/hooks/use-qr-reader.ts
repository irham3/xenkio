import { useBatch, type BatchJob } from '@/hooks/use-batch';
import { decodeQrFromImage } from '../lib/qr-utils';
import type { QrImageResult } from '../types';

async function scanImage(file: File, { signal }: BatchJob): Promise<QrImageResult> {
    let data: string | null;
    try {
        data = await decodeQrFromImage(file, signal);
    } catch (error) {
        if (signal.aborted) throw error;
        throw new Error('This image could not be read. Make sure it is a valid image file.');
    }
    if (data === null) throw new Error('No QR code found. Try a sharper or closer image.');
    return { data };
}

/** Scans any number of images, two at a time, as soon as they are added. */
export function useQrReader() {
    return useBatch<QrImageResult>(scanImage, { concurrency: 2 });
}
