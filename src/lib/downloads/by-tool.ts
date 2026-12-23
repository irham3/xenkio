import type { ItemState } from './store';

type Saved = Pick<ItemState, 'status' | 'size'>;

/** What a set of downloads is for. In a `choose` set one is enough; in an `all` set every one is needed. */
export type NeedRole = keyof typeof NEEDS;

interface NeedRule {
    label: string;
    pick: 'all' | 'one';
    /** The tool already does something useful without it. */
    optional?: true;
}

export const NEEDS = {
    needed: { label: 'Needed', pick: 'all' },
    choose: { label: 'Choose one', pick: 'one' },
    optional: { label: 'Optional', pick: 'one', optional: true },
    language: { label: 'Choose a language', pick: 'one' },
    scans: { label: 'For scanned pages, choose a language', pick: 'one', optional: true },
    select: { label: 'To select the object, choose one', pick: 'one' },
    fill: { label: 'To fill the gap, choose one', pick: 'one' },
    problem: { label: 'Choose by problem', pick: 'one' },
    subtitles: { label: 'For automatic subtitles, choose one', pick: 'one', optional: true },
    hear: { label: 'To hear speech, choose one', pick: 'one' },
    video: { label: 'For video files', pick: 'one', optional: true },
    write: { label: 'To write answers, choose one', pick: 'one', optional: true },
    family: { label: 'Choose a model family', pick: 'one' },
} satisfies Record<string, NeedRule>;

export interface ToolDownloads {
    slug: string;
    needs: { role: NeedRole; ids: string[] }[];
}

const MOZJPEG = { role: 'optional', ids: ['mozjpeg'] } as const;
const FFMPEG = { role: 'needed', ids: ['ffmpeg'] } as const;
const FFMPEG_FOR_VIDEO = { role: 'video', ids: ['ffmpeg'] } as const;
const CUTOUT = ['bg-standard', 'bg-detailed'];
const SELECT = ['sam-light', 'sam-quality'];
const ERASE = ['erase-quick', 'erase-best'];
const WHISPER = ['whisper-fast', 'whisper-accurate'];
const NOTES = ['notes-qwen', 'notes-qwen-large'];
const OCR = ['ind+eng', 'eng', 'spa+eng', 'fra+eng', 'deu+eng', 'rus+eng', 'ara+eng', 'hin+eng', 'chi_sim+eng']
    .concat('jpn+eng', 'kor+eng')
    .map((language) => `ocr-${language}`);
const TRANSLATION = ['id', 'es', 'fr', 'de', 'zh', 'ar', 'ru', 'nl']
    .flatMap((language) => [`translate-${language}-en`, `translate-en-${language}`])
    .concat('translate-ja-en', 'translate-m2m100');

type NeedsBySlug = Record<string, readonly { role: NeedRole; ids: string[] | readonly string[] }[]>;

const GROUPS: { name: string; tools: NeedsBySlug }[] = [
    {
        name: 'Photos',
        tools: {
            'background-remover': [
                { role: 'choose', ids: CUTOUT },
                { role: 'optional', ids: ['sam-light'] },
            ],
            'photo-compositor': [
                { role: 'choose', ids: CUTOUT },
                { role: 'optional', ids: ['harmonize-pctnet'] },
            ],
            'click-to-cut': [{ role: 'choose', ids: SELECT }],
            'move-object': [
                { role: 'select', ids: SELECT },
                { role: 'fill', ids: ERASE },
            ],
            'object-eraser': [{ role: 'choose', ids: ERASE }, MOZJPEG],
            'image-upscaler': [
                { role: 'choose', ids: ['upscale-photo', 'upscale-anime', 'upscale-faithful'] },
                MOZJPEG,
            ],
            'photo-fix': [{ role: 'problem', ids: ['photo-fix-denoise', 'photo-fix-deblur'] }, MOZJPEG],
            'colorize-photo': [
                { role: 'choose', ids: ['colorize-tiny', 'colorize-paper', 'colorize-artistic'] },
                MOZJPEG,
            ],
            'fix-closed-eyes': [{ role: 'needed', ids: ['face-mesh', 'open-eyes'] }, MOZJPEG],
            'face-expression': [{ role: 'needed', ids: ['face-mesh'] }, MOZJPEG],
            'face-anonymizer': [{ role: 'needed', ids: ['face'] }],
            'depth-map': [{ role: 'choose', ids: ['depth-compact', 'depth-gpu'] }],
            'extend-photo': [{ role: 'choose', ids: ['erase-quick', 'extend-best'] }],
            'sketch-to-image': [{ role: 'needed', ids: ['sketch-to-image'] }],
            'image-to-text': [{ role: 'language', ids: OCR }],
            'math-ocr': [{ role: 'choose', ids: ['math-ocr-mfr', 'math-ocr-mfr15'] }],
            'image-to-svg': [{ role: 'needed', ids: ['vtracer'] }],
            'image-compressor': [MOZJPEG],
            'image-converter': [{ role: 'optional', ids: ['avif', 'jxl'] }],
            'black-and-white': [MOZJPEG],
            'screenshot-beautifier': [{ role: 'optional', ids: ['mozjpeg', 'ocr-eng'] }],
        },
    },
    {
        name: 'Video and audio',
        tools: {
            'video-editor': [FFMPEG],
            'video-compressor': [FFMPEG],
            'video-to-gif': [FFMPEG, { role: 'optional', ids: ['gifski'] }],
            'add-subtitles-to-video': [FFMPEG, { role: 'subtitles', ids: WHISPER }],
            'jump-cut': [FFMPEG],
            'auto-trim': [FFMPEG],
            'slow-motion': [{ role: 'choose', ids: ['slow-motion-fast', 'slow-motion-detailed'] }],
            'audio-editor': [{ role: 'optional', ids: ['ffmpeg', 'rnnoise'] }],
            'reverb-echo': [{ role: 'optional', ids: ['ffmpeg', 'rnnoise'] }],
            'music-remover': [
                { role: 'choose', ids: ['music-gtcrn', 'music-umx', 'music-roformer'] },
                FFMPEG_FOR_VIDEO,
            ],
            'audio-eraser': [
                { role: 'needed', ids: ['music-gtcrn'] },
                {
                    role: 'choose',
                    ids: ['music-umx', 'music-roformer', 'music-stems-umx', 'music-stems-htdemucs'],
                },
                FFMPEG_FOR_VIDEO,
            ],
            'stem-splitter': [{ role: 'choose', ids: ['music-stems-umx', 'music-stems-htdemucs'] }],
        },
    },
    {
        name: 'Speech and text',
        tools: {
            'speech-to-text': [{ role: 'choose', ids: WHISPER }],
            'text-to-speech': [{ role: 'choose', ids: ['tts-kokoro', 'tts-kokoro-full', 'tts-voxcpm2'] }],
            interpreter: [
                { role: 'hear', ids: WHISPER },
                { role: 'language', ids: TRANSLATION },
            ],
            'meeting-notes': [
                { role: 'hear', ids: [...WHISPER, 'whisper-turbo'] },
                { role: 'optional', ids: ['voice'] },
                { role: 'write', ids: NOTES },
            ],
            'writing-assist': [{ role: 'choose', ids: NOTES }],
        },
    },
    {
        name: 'Documents',
        tools: {
            translator: [{ role: 'language', ids: TRANSLATION }],
            'chat-with-pdf': [
                { role: 'choose', ids: ['search-english', 'search-multilingual'] },
                { role: 'write', ids: NOTES },
            ],
            'redact-pdf': [
                { role: 'needed', ids: ['mupdf'] },
                { role: 'scans', ids: OCR },
            ],
            'pii-scrubber': [
                { role: 'choose', ids: ['pii-names-small', 'pii-names-large'] },
                { role: 'scans', ids: OCR },
            ],
            'pdf-to-word': [
                { role: 'needed', ids: ['python-pdf'] },
                { role: 'scans', ids: OCR },
            ],
            'searchable-pdf': [{ role: 'language', ids: OCR }],
            'edit-pdf': [{ role: 'scans', ids: OCR }],
            'office-to-pdf': [{ role: 'needed', ids: ['libreoffice'] }],
            'doc-to-md': [{ role: 'choose', ids: ['python-documents', 'python-markitdown'] }],
            'id-document-reader': [{ role: 'needed', ids: ['ocr-ocrb_int'] }],
            'pdf-reader': [{ role: 'optional', ids: ['hand'] }],
            'archive-extractor': [{ role: 'needed', ids: ['libarchive'] }],
        },
    },
    {
        name: 'Code, data and fonts',
        tools: {
            'csv-editor': [{ role: 'needed', ids: ['duckdb'] }],
            'sqlite-viewer': [{ role: 'needed', ids: ['sqlite'] }],
            'python-runner': [{ role: 'needed', ids: ['python-runner'] }],
            'token-counter': [
                {
                    role: 'family',
                    ids: ['tokenizer-qwen3', 'tokenizer-deepseek', 'tokenizer-phi4', 'tokenizer-mistral-nemo'],
                },
            ],
            'font-subsetter': [{ role: 'needed', ids: ['font'] }],
        },
    },
];

/** Every tool that can use a download, under the heading the Models drawer lists it with. */
export const TOOL_DOWNLOADS = GROUPS.map(({ name, tools }) => ({
    name,
    tools: Object.entries(tools).map(([slug, needs]): ToolDownloads => ({
        slug,
        needs: needs.map(({ role, ids }) => ({ role, ids: [...ids] })),
    })),
}));

const ALL = TOOL_DOWNLOADS.flatMap((group) => group.tools);

export const downloadsOf = (slug: string) => ALL.find((tool) => tool.slug === slug);

export const idsOf = (tool: ToolDownloads) => [...new Set(tool.needs.flatMap((need) => need.ids))];

/** Slugs of the tools that use one download. */
export const toolsUsing = (id: string) => ALL.filter((tool) => idsOf(tool).includes(id)).map((tool) => tool.slug);

/** Whether a tool does nothing useful until something is downloaded. */
export const needsDownload = (tool: ToolDownloads) =>
    tool.needs.some(({ role }) => !(NEEDS[role] as NeedRule).optional);

export type ToolReadiness =
    | { state: 'checking' | 'downloading' | 'ready' | 'unavailable' }
    /** `from` is set when the person picks one of several sizes. */
    | { state: 'missing'; bytes: number; from: boolean; optional: boolean };

/** Whether a tool can work now, or the least it still has to download. */
export function readiness(tool: ToolDownloads, items: Record<string, Saved | undefined>): ToolReadiness {
    const ids = idsOf(tool);
    if (ids.some((id) => !items[id])) return { state: 'checking' };
    if (ids.some((id) => items[id]?.status === 'downloading')) return { state: 'downloading' };

    const rule = (role: NeedRole): NeedRule => NEEDS[role];
    const required = tool.needs.filter(({ role }) => !rule(role).optional);
    const needs = required.length > 0 ? required : tool.needs;
    const isSaved = (id: string) => items[id]?.status === 'saved';
    const met = ({ role, ids: options }: ToolDownloads['needs'][number]) =>
        rule(role).pick === 'all' ? options.every(isSaved) : options.some(isSaved);
    const open = needs.filter((need) => !met(need));
    if (open.length === 0) return { state: 'ready' };

    // An option this device cannot run is not one the person can pick.
    const choices = open.map(({ role, ids: options }) => ({
        all: rule(role).pick === 'all',
        sizes: options.flatMap((id) => {
            const item = items[id];
            return !item || item.status === 'saved' || item.status === 'unavailable' ? [] : [item.size];
        }),
    }));
    if (choices.some(({ sizes }) => sizes.length === 0)) return { state: 'unavailable' };
    const bytes = choices.reduce(
        (total, { all, sizes }) => total + (all ? sizes.reduce((sum, size) => sum + size, 0) : Math.min(...sizes)),
        0,
    );
    return {
        state: 'missing',
        bytes,
        from: choices.some(({ all, sizes }) => !all && sizes.length > 1),
        optional: required.length === 0,
    };
}
