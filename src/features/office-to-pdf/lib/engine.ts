import { assertDownloaded } from '@/lib/downloads';
import { enginePath } from '@/lib/engine-path';
import { whenCachingReady } from '@/lib/service-worker';

export const DOWNLOAD_ID = 'libreoffice';
const VENDOR = enginePath('/vendor/libreoffice');
// The two large files are over this site's host limit, so they come from jsDelivr. The version is the
// package's in package.json, which scripts/vendor-workers.mjs checks.
export const ENGINE_BASE = 'https://cdn.jsdelivr.net/npm/@bentopdf/libreoffice-wasm@2.3.1/assets';
export const EXTENSIONS = ['docx', 'doc', 'odt', 'rtf', 'xlsx', 'xls', 'ods', 'pptx', 'ppt', 'odp'];

export const extensionOf = (name: string) => name.split('.').pop()?.toLowerCase() ?? '';

/** Fetches a gzipped engine file, from the saved copy once downloaded, and gives it an address as it was. */
async function unpacked(file: string, type: string): Promise<string> {
    const response = await fetch(`${ENGINE_BASE}/${file}.gz`);
    if (!response.ok || !response.body) throw new Error('A file of the engine is missing. Download it again.');
    const blob = await new Response(response.body.pipeThrough(new DecompressionStream('gzip'))).blob();
    return URL.createObjectURL(new Blob([blob], { type }));
}

interface Reply {
    type: string;
    data?: Uint8Array<ArrayBuffer>;
    error?: string;
}

export interface Office {
    toPdf: (file: File) => Promise<Blob>;
    dispose: () => void;
}

/** LibreOffice in a worker. Starting it takes a few hundred MB of memory, and a conversion up to about 1 GB. */
export async function startOffice(signal: AbortSignal): Promise<Office> {
    await assertDownloaded(DOWNLOAD_ID);
    await whenCachingReady();
    const urls = await Promise.all([
        unpacked('soffice.wasm', 'application/wasm'),
        unpacked('soffice.data', 'application/octet-stream'),
    ]);
    signal.throwIfAborted();
    const worker = new Worker(`${VENDOR}/browser.worker.global.js`);
    let pending: { resolve: (reply: Reply) => void; reject: (error: Error) => void } | null = null;
    const dispose = () => {
        worker.terminate();
        urls.forEach((url) => URL.revokeObjectURL(url));
        pending?.reject(new Error('Stopped'));
        pending = null;
    };
    signal.addEventListener('abort', dispose, { once: true });
    worker.onerror = () => {
        pending?.reject(new Error('The engine stopped. This device may not have enough memory.'));
        pending = null;
    };
    worker.onmessage = ({ data }: MessageEvent<Reply>) => {
        if (data.type === 'progress') return;
        if (data.type === 'error') pending?.reject(new Error(data.error));
        else pending?.resolve(data);
        pending = null;
    };
    const wait = (message?: object, transfer: Transferable[] = []) =>
        new Promise<Reply>((resolve, reject) => {
            pending = { resolve, reject };
            if (message) worker.postMessage(message, transfer);
        });

    try {
        await wait();
        await wait({
            type: 'init',
            id: 'init',
            sofficeJs: `${VENDOR}/soffice.js`,
            sofficeWorkerJs: `${VENDOR}/soffice.worker.js`,
            sofficeWasm: urls[0],
            sofficeData: urls[1],
        });
    } catch (error) {
        dispose();
        throw error;
    }

    return {
        async toPdf(file) {
            const inputData = new Uint8Array(await file.arrayBuffer());
            const message = {
                type: 'convert',
                id: file.name,
                inputData,
                inputExt: extensionOf(file.name),
                outputFormat: 'pdf',
            };
            const { data } = await wait(message, [inputData.buffer]);
            if (!data) throw new Error('No PDF was written.');
            return new Blob([data], { type: 'application/pdf' });
        },
        dispose,
    };
}
