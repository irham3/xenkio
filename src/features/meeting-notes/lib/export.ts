import type { Segment } from '../types';

export function clock(seconds: number): string {
    const total = Math.max(0, Math.floor(seconds));
    const pad = (n: number) => String(n).padStart(2, '0');
    const hours = Math.floor(total / 3600);
    const rest = `${pad(Math.floor(total / 60) % 60)}:${pad(total % 60)}`;
    return hours ? `${hours}:${rest}` : rest;
}

export function transcriptText(segments: Segment[], names: Record<string, string>): string {
    return segments.map((s) => `[${clock(s.start)}] ${names[s.speaker] ?? s.speaker}: ${s.text}`).join('\n');
}

export function download(content: Blob | string, name: string): void {
    const blob = typeof content === 'string' ? new Blob([content], { type: 'text/plain;charset=utf-8' }) : content;
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = name;
    link.click();
    // Some browsers read the file after the click returns.
    setTimeout(() => URL.revokeObjectURL(url), 60_000);
}
