export interface PackItem {
    id: string;
    label: string;
    /** Tools that need this download. */
    tools: string;
    /** A failure is shown as skipped, not as an error (e.g. a model that needs WebGPU). */
    optional?: boolean;
    run: () => Promise<void>;
}

/**
 * Every engine and model that tools normally fetch on first use. Run one after another to spare memory
 * and bandwidth. Models are only downloaded, not started.
 */
export const PACK_ITEMS: PackItem[] = [
    {
        // The id is what the browser remembers as saved. Change it when this list of files grows, so
        // someone who saved before is offered the download again.
        id: 'app-2',
        label: 'Every tool page and its code',
        tools: 'All tools',
        run: async () => {
            const [{ TOOLS }, { prefetchApp }] = await Promise.all([import('@/data/tools'), import('@/lib/prefetch')]);
            await prefetchApp(TOOLS.map((tool) => tool.href));
        },
    },
    {
        id: 'background-remover',
        label: 'Background removal model',
        tools: 'Remove Background',
        run: () =>
            import('@/features/background-remover/lib/prefetch').then((m) => m.prefetchBackgroundModel('standard')),
    },
    {
        id: 'image-upscaler',
        label: 'Image upscaling models (Photo, Anime and line art, Faithful)',
        tools: 'AI Image Upscaler',
        run: () => import('@/features/image-upscaler/lib/prefetch').then((m) => m.prefetchUpscaleModels()),
    },
    {
        id: 'object-eraser',
        label: 'Object erasing models (Best and Quick)',
        tools: 'AI Object Eraser',
        run: () => import('@/features/object-eraser/lib/prefetch').then((m) => m.prefetchEraserModels()),
    },
    {
        id: 'image-encoder',
        label: 'Smaller JPEG encoder (MozJPEG)',
        tools: 'Image Compressor, Screenshot Beautifier',
        run: () => import('@/features/image-compressor/lib/mozjpeg').then((m) => m.warmMozjpeg()),
    },
    {
        id: 'whisper',
        label: 'Speech recognition model',
        tools: 'Speech to Text',
        run: () => import('@/features/speech-to-text/lib/prefetch').then((m) => m.prefetchWhisperModel()),
    },
    {
        id: 'face-detector',
        label: 'Face detection model',
        tools: 'Face Anonymizer',
        run: () =>
            import('@/features/face-anonymizer/lib/face-detection').then((m) =>
                m.loadFaceDetector().then(() => undefined),
            ),
    },
    {
        id: 'video-engine',
        label: 'Video engine (FFmpeg)',
        tools: 'Video to GIF, Video Editor, Audio Editor, Extract Audio',
        run: () =>
            import('@/features/video-compressor/lib/ffmpeg').then(async (m) => {
                await m.getFFmpeg();
                m.terminateFFmpeg();
            }),
    },
    {
        id: 'csv-engine',
        label: 'Database engine (DuckDB)',
        tools: 'CSV Editor',
        run: () => import('@/features/csv-editor/lib/prefetch').then((m) => m.prefetchCsvEngine()),
    },
    {
        id: 'redact-engine',
        label: 'Redaction engine (MuPDF)',
        tools: 'Redact PDF',
        run: () => import('@/features/redact-pdf/lib/prefetch').then((m) => m.prefetchRedactEngine()),
    },
    {
        id: 'ocr',
        label: 'Text recognition (OCR) for Indonesian and English',
        tools: 'PDF to Word, Screenshot Beautifier',
        run: () => import('@/features/pdf-to-word/utils/ocr').then((m) => m.warmOcr('ind+eng')),
    },
    {
        id: 'ocr-languages',
        label: 'Text recognition (OCR) for the other document languages',
        tools: 'PDF to Word',
        run: () =>
            import('@/features/pdf-to-word/utils/ocr').then(async (m) => {
                for (const { value } of m.OCR_LANGUAGES) await m.warmOcr(value);
            }),
    },
    {
        id: 'hand-tracking',
        label: 'Hand tracking model',
        tools: 'PDF Reader gestures',
        run: () => import('@/features/pdf-reader/lib/gesture-session').then((m) => m.warmHandModel()),
    },
    {
        id: 'python-pdf',
        label: 'Python runtime for PDF conversion',
        tools: 'PDF to Word',
        run: () => import('@/features/pdf-to-word/utils/engine').then((m) => m.loadEngine().then(() => undefined)),
    },
    {
        id: 'python-documents',
        label: 'Python runtime and document converters',
        tools: 'Document to Markdown',
        run: () =>
            import('@/features/doc-to-md/lib/engine').then(async (m) => {
                const { degraded } = await m.prepareEngine('preload');
                if (degraded) throw new Error('Some converter packages did not download');
            }),
    },
    {
        id: 'background-remover-detailed',
        label: 'High detail background model (needs WebGPU)',
        tools: 'Remove Background',
        optional: true,
        run: () =>
            import('@/features/background-remover/lib/prefetch').then((m) => m.prefetchBackgroundModel('detailed')),
    },
];
