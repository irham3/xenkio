export type FileKind = 'image' | 'pdf' | 'video' | 'audio' | 'document' | 'data' | 'archive' | 'text' | 'encrypted';

/**
 * Tool slugs worth suggesting for each kind of file, best first. The chosen file is
 * handed to the tool, so each needs a file input or `useHandedText`.
 */
export const KIND_TOOLS: Record<FileKind, string[]> = {
    pdf: [
        'edit-pdf',
        'merge-pdf',
        'split-pdf',
        'organize-pdf',
        'pdf-compressor',
        'sign-pdf',
        'pdf-to-word',
        'pdf-to-excel',
        'pdf-to-image',
        'protect-unlock-pdf',
        'redact-pdf',
        'pii-scrubber',
        'pdf-page-numbers',
        'watermark-pdf',
    ],
    image: [
        'image-compressor',
        'image-converter',
        'image-resizer',
        'black-and-white',
        'face-expression',
        'fix-closed-eyes',
        'background-remover',
        'object-eraser',
        'extend-photo',
        'move-object',
        'photo-fix',
        'colorize-photo',
        'image-to-pdf',
        'image-to-text',
        'id-document-reader',
        'screenshot-beautifier',
        'exif-viewer',
    ],
    video: [
        'video-editor',
        'video-compressor',
        'video-to-gif',
        'extract-audio',
        'audio-eraser',
        'reverb-echo',
        'add-subtitles-to-video',
        'jump-cut',
        'auto-trim',
        'slow-motion',
        'auto-frame',
        'speech-to-text',
        'video-telemetry-map',
    ],
    audio: ['audio-editor', 'audio-eraser', 'reverb-echo', 'speech-to-text'],
    document: ['doc-to-md', 'word-to-pdf'],
    data: ['csv-editor', 'json-formatter', 'json-to-csv', 'data-checker'],
    archive: ['zip-extractor', 'archive-extractor', 'file-encryptor'],
    text: ['markdown-editor', 'word-counter', 'text-cleaner', 'html-formatter', 'svg-optimizer'],
    encrypted: ['file-encryptor'],
};

export const KIND_LABEL: Record<FileKind, string> = {
    pdf: 'a PDF',
    image: 'an image',
    video: 'a video',
    audio: 'an audio file',
    document: 'a Word document',
    data: 'a data file',
    archive: 'a ZIP archive',
    text: 'a text file',
    encrypted: 'an encrypted age file',
};

const EXTENSIONS: Record<string, FileKind> = {
    pdf: 'pdf',
    jpg: 'image',
    jpeg: 'image',
    png: 'image',
    webp: 'image',
    gif: 'image',
    avif: 'image',
    jxl: 'image',
    bmp: 'image',
    heic: 'image',
    mp4: 'video',
    mov: 'video',
    webm: 'video',
    mkv: 'video',
    avi: 'video',
    mp3: 'audio',
    wav: 'audio',
    m4a: 'audio',
    aac: 'audio',
    opus: 'audio',
    ogg: 'audio',
    flac: 'audio',
    docx: 'document',
    doc: 'document',
    json: 'data',
    csv: 'data',
    tsv: 'data',
    parquet: 'data',
    xlsx: 'data',
    ndjson: 'data',
    zip: 'archive',
    age: 'encrypted',
    txt: 'text',
    md: 'text',
    html: 'text',
    htm: 'text',
    svg: 'text',
};

/** What kind of file this is, from its MIME type first and its extension second. Null when unknown. */
export function kindOf(name: string, mime: string): FileKind | null {
    const type = mime.toLowerCase();
    if (type === 'application/pdf') return 'pdf';
    if (type === 'image/svg+xml') return 'text';
    if (type.startsWith('image/')) return 'image';
    if (type.startsWith('video/')) return 'video';
    if (type.startsWith('audio/')) return 'audio';
    if (type === 'application/zip') return 'archive';
    const dot = name.lastIndexOf('.');
    if (dot < 0) return null;
    return EXTENSIONS[name.slice(dot + 1).toLowerCase()] ?? null;
}
