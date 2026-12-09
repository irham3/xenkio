export type ExportFormat = 'mp3' | 'wav' | 'm4a' | 'ogg' | 'flac';

export interface FormatInfo {
    id: ExportFormat;
    label: string;
    ext: string;
    mime: string;
    /** Choices in kbps; null for lossless formats. */
    bitrates: number[] | null;
    defaultBitrate: number;
    hint: string;
}

export const FORMATS: FormatInfo[] = [
    {
        id: 'mp3',
        label: 'MP3',
        ext: 'mp3',
        mime: 'audio/mpeg',
        bitrates: [128, 192, 256, 320],
        defaultBitrate: 192,
        hint: 'Plays everywhere',
    },
    {
        id: 'm4a',
        label: 'M4A (AAC)',
        ext: 'm4a',
        mime: 'audio/mp4',
        bitrates: [96, 128, 192, 256],
        defaultBitrate: 192,
        hint: 'Apple devices, smaller than MP3',
    },
    {
        id: 'ogg',
        label: 'Ogg (Opus)',
        ext: 'ogg',
        mime: 'audio/ogg',
        bitrates: [64, 96, 128, 160],
        defaultBitrate: 128,
        hint: 'Smallest for speech and the web',
    },
    {
        id: 'wav',
        label: 'WAV',
        ext: 'wav',
        mime: 'audio/wav',
        bitrates: null,
        defaultBitrate: 0,
        hint: 'Uncompressed, for further editing',
    },
    {
        id: 'flac',
        label: 'FLAC',
        ext: 'flac',
        mime: 'audio/flac',
        bitrates: null,
        defaultBitrate: 0,
        hint: 'Lossless and about half the size of WAV',
    },
];

export const formatInfo = (id: ExportFormat): FormatInfo => FORMATS.find((format) => format.id === id) ?? FORMATS[0];

/** Name of the exported file: the first source's name without its extension, then `-edited`. */
export function exportName(sourceName: string, format: ExportFormat): string {
    const base = sourceName.replace(/\.[^/.]+$/, '').trim() || 'audio';
    return `${base}-edited.${formatInfo(format).ext}`;
}

/** Bytes a 16-bit WAV of this length takes, header included. */
export const wavSize = (frames: number, channels: number) => 44 + frames * channels * 2;

/**
 * Rough output size before export. Exact for WAV; lossy formats follow the bitrate; FLAC is taken as 55% of WAV,
 * which is typical for music and pessimistic for speech.
 */
export function estimateSize(
    format: ExportFormat,
    bitrate: number,
    frames: number,
    channels: number,
    sampleRate: number,
): number {
    const wav = wavSize(frames, channels);
    if (format === 'wav') return wav;
    if (format === 'flac') return Math.round(wav * 0.55);
    return Math.round(((bitrate * 1000) / 8) * (frames / sampleRate));
}

/** `1.4 MB` style size for summaries. */
export function formatBytes(bytes: number): string {
    if (bytes < 1024) return `${bytes} B`;
    const units = ['KB', 'MB', 'GB'];
    let value = bytes / 1024;
    let unit = 0;
    while (value >= 1024 && unit < units.length - 1) {
        value /= 1024;
        unit++;
    }
    return `${value.toFixed(value < 10 ? 1 : 0)} ${units[unit]}`;
}
