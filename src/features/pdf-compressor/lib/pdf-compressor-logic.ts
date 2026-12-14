import { PDFArray, PDFDocument, PDFName, PDFNumber, PDFRawStream, PDFRef, PDFStream } from 'pdf-lib';
import { getPdfjs, getPdfPage } from '@/lib/pdf-worker';
import { loadPdfDocument, pdfBlob } from '@/features/merge-pdf/lib/pdf-utils';
import { readJpegOrientation } from '@/features/image-to-pdf/lib/jpeg-orientation';
import { CompressionSettings } from '../types';
import { Profile, resolveProfile } from './settings';
import { MAX_PASSES, planTargetSteps } from './target-steps';

// Longest canvas side used when flattening, so poster-sized pages still render.
const MAX_RENDER_SIDE = 4096;

type Progress = (percent: number) => void;

/** Lets the browser paint and handle clicks between heavy steps, so Cancel stays live. */
const yieldToBrowser = () => new Promise<void>((resolve) => setTimeout(resolve, 0));

function filterNames(stream: PDFStream): string[] {
    const filter = stream.dict.lookup(PDFName.of('Filter'));
    const filters = filter instanceof PDFArray ? filter.asArray() : filter ? [filter] : [];
    return filters.map((name) => name.toString());
}

async function encodeJpeg(canvas: HTMLCanvasElement, quality: number): Promise<Uint8Array> {
    const blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, 'image/jpeg', quality));
    if (!blob) throw new Error('Could not encode a page image');
    return new Uint8Array(await blob.arrayBuffer());
}

/** True for colour spaces a browser can re-encode without changing how the PDF reads them. */
function isGrayOrRgb(image: PDFRawStream): boolean {
    const space = image.dict.lookup(PDFName.of('ColorSpace'));
    if (space === PDFName.of('DeviceRGB') || space === PDFName.of('DeviceGray')) return true;
    if (!(space instanceof PDFArray) || space.lookup(0) !== PDFName.of('ICCBased')) return false;
    const profile = space.lookup(1);
    if (!(profile instanceof PDFStream)) return false;
    const components = profile.dict.lookup(PDFName.of('N'));
    return components instanceof PDFNumber && (components.asNumber() === 1 || components.asNumber() === 3);
}

/** A matte soft mask must keep the same pixel dimensions as its image. */
function hasMatte(image: PDFRawStream): boolean {
    const mask = image.dict.lookup(PDFName.of('SMask'));
    return mask instanceof PDFStream && mask.dict.has(PDFName.of('Matte'));
}

function canRecompress(stream: PDFRawStream): boolean {
    const { dict } = stream;
    const filters = filterNames(stream);
    return (
        dict.lookup(PDFName.of('Subtype')) === PDFName.of('Image') &&
        filters.length === 1 &&
        filters[0] === '/DCTDecode' &&
        // These refer to exact sample values, which lossy re-encoding changes.
        !['Decode', 'DecodeParms', 'Mask', 'ImageMask'].some((key) => dict.has(PDFName.of(key))) &&
        !hasMatte(stream) &&
        isGrayOrRgb(stream) &&
        readJpegOrientation(stream.contents) === 1
    );
}

async function recompressImage(
    pdf: PDFDocument,
    ref: PDFRef,
    image: PDFRawStream,
    { quality, maxImageSide }: Profile,
): Promise<void> {
    // PDF viewers ignore colour profiles inside the JPEG, so the decoder must too.
    const bitmap = await createImageBitmap(new Blob([new Uint8Array(image.contents)], { type: 'image/jpeg' }), {
        colorSpaceConversion: 'none',
    });
    const canvas = document.createElement('canvas');
    try {
        const scale = Math.min(1, maxImageSide / Math.max(bitmap.width, bitmap.height));
        canvas.width = Math.max(1, Math.round(bitmap.width * scale));
        canvas.height = Math.max(1, Math.round(bitmap.height * scale));
        const context = canvas.getContext('2d');
        if (!context) throw new Error('Canvas is not available');
        context.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
        const bytes = await encodeJpeg(canvas, quality);
        // Not worth a generation of quality loss for less than a tenth.
        if (bytes.length >= image.contents.length * 0.9) return;

        const dict = image.dict.clone(pdf.context);
        dict.set(PDFName.of('Width'), PDFNumber.of(canvas.width));
        dict.set(PDFName.of('Height'), PDFNumber.of(canvas.height));
        dict.set(PDFName.of('BitsPerComponent'), PDFNumber.of(8));
        dict.set(PDFName.of('Filter'), PDFName.of('DCTDecode'));
        // Canvas always writes three channels.
        const space = dict.lookup(PDFName.of('ColorSpace'));
        const profile = space instanceof PDFArray ? space.lookup(1) : undefined;
        const isGray =
            space === PDFName.of('DeviceGray') ||
            (profile instanceof PDFStream && profile.dict.lookup(PDFName.of('N'))?.toString() === '1');
        if (isGray) dict.set(PDFName.of('ColorSpace'), PDFName.of('DeviceRGB'));
        pdf.context.assign(ref, PDFRawStream.of(dict, bytes));
    } finally {
        bitmap.close();
        canvas.width = 0;
        canvas.height = 0;
    }
}

/** Soft masks must stay grayscale, so they are never re-encoded. */
function findMaskRefs(streams: [PDFRef, PDFRawStream][]): Set<PDFRef> {
    const masks = new Set<PDFRef>();
    for (const [, stream] of streams) {
        const mask = stream.dict.get(PDFName.of('SMask'));
        if (mask instanceof PDFRef) masks.add(mask);
    }
    return masks;
}

/** Re-encodes JPEG images and deflates raw streams in place; text and vectors are untouched. */
async function shrinkStreams(
    pdf: PDFDocument,
    profile: Profile,
    signal: AbortSignal,
    onProgress: Progress,
): Promise<void> {
    const streams: [PDFRef, PDFRawStream][] = [];
    for (const [ref, object] of pdf.context.enumerateIndirectObjects()) {
        if (object instanceof PDFRawStream) streams.push([ref, object]);
    }
    const masks = findMaskRefs(streams);

    for (const [index, [ref, stream]] of streams.entries()) {
        signal.throwIfAborted();
        // Images yield on their own; this keeps long runs of small streams from blocking the page.
        if (index % 200 === 199) await yieldToBrowser();
        if (!masks.has(ref) && canRecompress(stream)) {
            try {
                await recompressImage(pdf, ref, stream, profile);
                await yieldToBrowser();
            } catch (error) {
                console.warn('Kept an image that could not be re-encoded:', error);
            }
        } else if (
            !stream.dict.has(PDFName.of('Filter')) &&
            stream.dict.lookup(PDFName.of('Type')) !== PDFName.of('Metadata')
        ) {
            const packed = pdf.context.flateStream(stream.contents);
            if (packed.getContentsSize() < stream.contents.length) {
                for (const [key, value] of stream.dict.entries()) {
                    if (key !== PDFName.of('Length')) packed.dict.set(key, value);
                }
                pdf.context.assign(ref, packed);
            }
        }
        onProgress(Math.round(((index + 1) / streams.length) * 100));
    }
}

function stripMetadata(pdf: PDFDocument): void {
    const { context, catalog } = pdf;
    const info = context.trailerInfo.Info;
    if (info instanceof PDFRef) context.delete(info);
    context.trailerInfo.Info = undefined;

    const xmp = catalog.get(PDFName.of('Metadata'));
    if (xmp instanceof PDFRef) context.delete(xmp);
    catalog.delete(PDFName.of('Metadata'));
}

function hasUnrenderableImages(pdf: PDFDocument): boolean {
    return pdf.context
        .enumerateIndirectObjects()
        .some(
            ([, object]) =>
                object instanceof PDFStream &&
                filterNames(object).some((name) => name === '/JPXDecode' || name === '/JBIG2Decode'),
        );
}

function copyMetadata(source: PDFDocument, target: PDFDocument): void {
    const title = source.getTitle();
    const author = source.getAuthor();
    const subject = source.getSubject();
    const keywords = source.getKeywords();
    if (title) target.setTitle(title);
    if (author) target.setAuthor(author);
    if (subject) target.setSubject(subject);
    if (keywords) target.setKeywords([keywords]);
}

/** Replaces every page with a JPEG picture of itself, keeping the page dimensions. */
async function flattenPages(
    data: ArrayBuffer,
    { quality, renderScale }: Profile,
    signal: AbortSignal,
    onProgress: Progress,
): Promise<PDFDocument> {
    const pdfjs: typeof import('pdfjs-dist') = await getPdfjs();
    const loadingTask = pdfjs.getDocument({ data });
    const canvas = document.createElement('canvas');
    try {
        const source = await loadingTask.promise;
        const output = await PDFDocument.create({ updateMetadata: false });
        for (let pageNumber = 1; pageNumber <= source.numPages; pageNumber++) {
            signal.throwIfAborted();
            const page = await getPdfPage(source, pageNumber);
            const size = page.getViewport({ scale: 1 });
            const scale = Math.min(renderScale, MAX_RENDER_SIDE / Math.max(size.width, size.height));
            const viewport = page.getViewport({ scale });
            canvas.width = viewport.width;
            canvas.height = viewport.height;
            // "print" renders without waiting for animation frames, so background tabs keep going.
            await page.render({ canvas, viewport, intent: 'print' }).promise;
            const image = await output.embedJpg(await encodeJpeg(canvas, quality));
            output
                .addPage([size.width, size.height])
                .drawImage(image, { x: 0, y: 0, width: size.width, height: size.height });
            page.cleanup();
            onProgress(Math.round((pageNumber / source.numPages) * 100));
        }
        return output;
    } finally {
        canvas.width = 0;
        canvas.height = 0;
        await loadingTask.destroy();
    }
}

async function compressOnce(
    file: File,
    settings: CompressionSettings,
    profile: Profile,
    signal: AbortSignal,
    onProgress: Progress,
): Promise<Blob> {
    const source = await loadPdfDocument(await file.arrayBuffer(), { updateMetadata: false });
    // Throws early on files whose page tree is broken.
    if (source.getPageCount() === 0) throw new Error('This PDF has no pages.');

    let output = source;
    if (settings.flattenPages) {
        if (hasUnrenderableImages(source)) {
            throw new Error(
                'This PDF uses JPEG 2000 or JBIG2 images that cannot be flattened. Turn off flattening and try again.',
            );
        }
        output = await flattenPages(await file.arrayBuffer(), profile, signal, onProgress);
        if (!settings.removeMetadata) copyMetadata(source, output);
    } else {
        await shrinkStreams(source, profile, signal, onProgress);
        if (settings.removeMetadata) stripMetadata(source);
    }
    signal.throwIfAborted();

    return pdfBlob(await output.save({ useObjectStreams: true, addDefaultPage: false, updateFieldAppearances: false }));
}

export interface CompressionOutput {
    blob: Blob;
    /** True when a target size was set and even the smallest result stayed above it. */
    missedTarget: boolean;
}

export async function compressPdf(
    file: File,
    settings: CompressionSettings,
    signal: AbortSignal,
    onProgress: Progress,
): Promise<CompressionOutput> {
    const profile = resolveProfile(settings);
    if (settings.targetBytes === null) {
        return { blob: await compressOnce(file, settings, profile, signal, onProgress), missedTarget: false };
    }

    const blobs = new Map<string, Blob>();
    let pass = 0;
    const outcome = await planTargetSteps(
        settings.targetBytes,
        { quality: profile.quality, maxSide: profile.maxImageSide },
        async (attempt) => {
            const index = pass++;
            const blob = await compressOnce(
                file,
                settings,
                { ...profile, quality: attempt.quality, maxImageSide: attempt.maxSide },
                signal,
                (percent) => onProgress(Math.min(99, Math.round(((index + percent / 100) / MAX_PASSES) * 100))),
            );
            blobs.set(`${attempt.quality}:${attempt.maxSide}`, blob);
            return blob.size;
        },
        // Flattened pages ignore the image-size step, so only quality is searched.
        settings.flattenPages ? [profile.maxImageSide] : undefined,
    );
    const blob = blobs.get(`${outcome.quality}:${outcome.maxSide}`);
    if (!blob) throw new Error('Could not compress this PDF.');
    return { blob, missedTarget: !outcome.reached };
}
