import type { TranscriptChunk } from '../types';

function timestamp(seconds: number): string {
    const ms = Math.max(0, Math.round(seconds * 1000));
    const pad = (n: number, width = 2) => String(n).padStart(width, '0');
    return `${pad(Math.floor(ms / 3600000))}:${pad(Math.floor(ms / 60000) % 60)}:${pad(Math.floor(ms / 1000) % 60)},${pad(ms % 1000, 3)}`;
}

/** Builds SubRip subtitles from timestamped transcript chunks. */
export function toSrt(chunks: TranscriptChunk[]): string {
    return chunks
        .filter(chunk => chunk.text)
        .map((chunk, i) => `${i + 1}\n${timestamp(chunk.start)} --> ${timestamp(chunk.end)}\n${chunk.text}\n`)
        .join('\n');
}
