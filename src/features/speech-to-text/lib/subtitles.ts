import type { TranscriptChunk } from '../types';

function timestamp(seconds: number, separator: ',' | '.'): string {
    const ms = Math.max(0, Math.round(seconds * 1000));
    const pad = (n: number, width = 2) => String(n).padStart(width, '0');
    return `${pad(Math.floor(ms / 3600000))}:${pad(Math.floor(ms / 60000) % 60)}:${pad(Math.floor(ms / 1000) % 60)}${separator}${pad(ms % 1000, 3)}`;
}

function cues(chunks: TranscriptChunk[], separator: ',' | '.'): string {
    return chunks
        .filter((chunk) => chunk.text)
        .map(
            (chunk, i) =>
                `${i + 1}\n${timestamp(chunk.start, separator)} --> ${timestamp(chunk.end, separator)}\n${chunk.text}\n`,
        )
        .join('\n');
}

/** Builds SubRip subtitles from timestamped transcript chunks. */
export function toSrt(chunks: TranscriptChunk[]): string {
    return cues(chunks, ',');
}

/** Builds WebVTT subtitles, the format HTML video players read. */
export function toVtt(chunks: TranscriptChunk[]): string {
    return `WEBVTT\n\n${cues(chunks, '.')}`;
}
