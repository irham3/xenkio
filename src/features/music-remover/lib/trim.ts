import type { TrimRange } from '../types';

/** Formats seconds as MM:SS (or H:MM:SS if >= 1 hour). */
export function formatMediaDuration(seconds: number): string {
    const total = Math.max(0, Math.round(seconds));
    const h = Math.floor(total / 3600);
    const m = Math.floor((total % 3600) / 60);
    const s = total % 60;
    if (h > 0) return `${h}:${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
    return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}

/** Parses seconds, MM:SS, or HH:MM:SS. Returns null if blank, or NaN if invalid. */
export function parseTimeInput(raw: string): number | null {
    const trimmed = raw.trim();
    if (!trimmed) return null;

    const parts = trimmed.split(':');
    if (parts.some((p) => p.trim() === '' || Number.isNaN(Number(p)))) return Number.NaN;

    if (parts.length === 1) {
        const s = Number(parts[0]);
        return Number.isFinite(s) && s >= 0 ? s : Number.NaN;
    }
    if (parts.length === 2) {
        const m = Number(parts[0]);
        const s = Number(parts[1]);
        return Number.isFinite(m) && Number.isFinite(s) && m >= 0 && s >= 0 ? m * 60 + s : Number.NaN;
    }
    if (parts.length === 3) {
        const h = Number(parts[0]);
        const m = Number(parts[1]);
        const s = Number(parts[2]);
        return Number.isFinite(h) && Number.isFinite(m) && Number.isFinite(s) && h >= 0 && m >= 0 && s >= 0
            ? h * 3600 + m * 60 + s
            : Number.NaN;
    }
    return Number.NaN;
}

export type TrimValidation = { valid: true; trim: TrimRange; warning?: string } | { valid: false; error: string };

export function validateTrimRange(startRaw: string, endRaw: string, durationSec: number | null): TrimValidation {
    const startParsed = parseTimeInput(startRaw);
    const endParsed = parseTimeInput(endRaw);

    if (Number.isNaN(startParsed)) {
        return { valid: false, error: 'Invalid start time (use seconds or MM:SS).' };
    }
    if (Number.isNaN(endParsed)) {
        return { valid: false, error: 'Invalid end time (use seconds or MM:SS).' };
    }

    const startSec = startParsed ?? 0;
    const endSec = endParsed;

    if (endSec !== null && endSec <= startSec) {
        return { valid: false, error: 'End time must be greater than start time.' };
    }

    if (durationSec !== null && durationSec > 0) {
        if (startSec >= durationSec) {
            return {
                valid: false,
                error: `Start time (${formatMediaDuration(startSec)}) exceeds file duration (${formatMediaDuration(durationSec)}).`,
            };
        }
        if (endSec !== null && endSec > durationSec) {
            return {
                valid: true,
                trim: { startSec, endSec: durationSec },
                warning: 'End time clamped to file duration.',
            };
        }
    }

    return { valid: true, trim: { startSec, endSec } };
}
