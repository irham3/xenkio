import { TOOLS, type ToolData } from '@/data/tools';
import { toolsBySlug } from '@/lib/tool-slug';

/** How the Tools menu splits the two long categories. */
export const TOOL_GROUPS: Record<string, { label: string; slugs: string[] }[]> = {
    documents: [
        {
            label: 'Arrange',
            slugs: [
                'merge-pdf',
                'split-pdf',
                'organize-pdf',
                'crop-pdf',
                'pdf-page-numbers',
                'normalize-pdf',
                'zip-extractor',
                'archive-extractor',
            ],
        },
        { label: 'Edit and sign', slugs: ['edit-pdf', 'sign-pdf', 'stamp-pdf', 'watermark-pdf', 'invoice-generator'] },
        {
            label: 'Convert',
            slugs: [
                'document-scanner',
                'id-document-reader',
                'image-to-pdf',
                'pdf-to-image',
                'pdf-to-word',
                'searchable-pdf',
                'chat-with-pdf',
                'pdf-to-excel',
                'word-to-pdf',
                'office-to-pdf',
                'doc-to-md',
                'cv-builder',
                'translator',
            ],
        },
        {
            label: 'Protect and review',
            slugs: ['protect-unlock-pdf', 'redact-pdf', 'pii-scrubber', 'pdf-compressor', 'compare-pdf', 'pdf-reader'],
        },
    ],
    'media-images': [
        {
            label: 'Photos',
            slugs: [
                'background-remover',
                'photo-compositor',
                'click-to-cut',
                'image-upscaler',
                'object-eraser',
                'extend-photo',
                'move-object',
                'sketch-to-image',
                'photo-fix',
                'colorize-photo',
                'image-compressor',
                'image-converter',
                'image-cropper',
                'image-resizer',
                'black-and-white',
                'face-expression',
                'fix-closed-eyes',
                'image-annotator',
                'screenshot-beautifier',
                'instagram-carousel',
                'face-anonymizer',
                'exif-viewer',
                'duplicate-photo-finder',
                'depth-map',
                'photo-renamer',
                'image-to-text',
                'math-ocr',
                'favicon-generator',
                'image-to-svg',
                'image-to-base64',
            ],
        },
        {
            label: 'Video and audio',
            slugs: [
                'video-editor',
                'video-compressor',
                'video-downloader',
                'video-to-gif',
                'video-telemetry-map',
                'audio-editor',
                'reverb-echo',
                'music-remover',
                'stem-splitter',
                'audio-eraser',
                'add-subtitles-to-video',
                'jump-cut',
                'auto-trim',
                'slow-motion',
                'auto-frame',
                'extract-audio',
                'screen-recorder',
                'sound-recorder',
                'running-text',
            ],
        },
        { label: 'Codes', slugs: ['qr-code-generator', 'qr-code-reader', 'wifi-qr-code', 'barcode-generator'] },
    ],
};

/** Category names short enough for a folder tab. */
export const SHORT_NAMES: Record<string, string> = {
    documents: 'PDF',
    'media-images': 'Media',
    'security-privacy': 'Security',
    'developer-tools': 'Developer',
    'design-tools': 'Design',
    'text-utilities': 'Text',
    'web-seo': 'Web & SEO',
    calculators: 'Calculators',
};

const COLUMNS = 4;

export interface ToolColumn {
    label: string | null;
    tools: ToolData[];
}

/** The columns of one category: its named groups, or its tools flowed evenly. */
export function toolColumns(categoryId: string): ToolColumn[] {
    const groups = TOOL_GROUPS[categoryId];
    if (groups) return groups.map(({ label, slugs }) => ({ label, tools: toolsBySlug(slugs) }));
    const tools = TOOLS.filter((tool) => tool.categoryId === categoryId);
    const size = Math.ceil(tools.length / COLUMNS);
    return Array.from({ length: COLUMNS }, (_, index) => ({
        label: null,
        tools: tools.slice(index * size, (index + 1) * size),
    })).filter((column) => column.tools.length > 0);
}
