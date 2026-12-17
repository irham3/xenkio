import type { Worker } from 'tesseract.js';
import { MRZ_LANG_PATH, MRZ_LANGUAGE } from '@/lib/downloads/catalog';
import { createOcrWorker } from '@/features/pdf-to-word/utils/ocr';
import { openPage, renderPage, type ScanPage } from '@/features/document-scanner/lib/scan';
import { findMrzLines, parseTd3, type MrzResult } from './mrz';

/** The MRZ sits in the bottom part of the data page. */
const MRZ_SHARE = 0.3;
const PAGE_SIDE = 2000;

export async function createMrzWorker(): Promise<Worker> {
    const worker = await createOcrWorker(MRZ_LANGUAGE, undefined, { langPath: MRZ_LANG_PATH, gzip: false });
    const { PSM } = await import('tesseract.js');
    await worker.setParameters({ tessedit_pageseg_mode: PSM.SINGLE_BLOCK });
    return worker;
}

/** Opens a photo of the data page. When no page edge is found, the corners start at the photo's own corners. */
export async function openPassport(file: File): Promise<ScanPage> {
    const page = await openPage(file);
    if (page.found) return page;
    const { width, height } = page;
    return {
        ...page,
        corners: [
            { x: 0, y: 0 },
            { x: width, y: 0 },
            { x: width, y: height },
            { x: 0, y: height },
        ],
    };
}

async function mrzStrip(page: ScanPage): Promise<HTMLCanvasElement> {
    const bitmap = await createImageBitmap(await renderPage(page, 'grey', PAGE_SIDE));
    const top = Math.round(bitmap.height * (1 - MRZ_SHARE));
    const canvas = document.createElement('canvas');
    canvas.width = bitmap.width;
    canvas.height = bitmap.height - top;
    canvas.getContext('2d')?.drawImage(bitmap, 0, top, canvas.width, canvas.height, 0, 0, canvas.width, canvas.height);
    bitmap.close();
    return canvas;
}

/** The flattened page's MRZ, read and checked. Null when no MRZ was found. */
export async function readPassport(page: ScanPage, worker: Worker): Promise<MrzResult | null> {
    const strip = await mrzStrip(page);
    try {
        const { data } = await worker.recognize(strip);
        const lines = findMrzLines(data.text);
        return lines ? parseTd3(...lines) : null;
    } finally {
        strip.width = 0;
        strip.height = 0;
    }
}
