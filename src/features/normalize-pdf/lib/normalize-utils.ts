import type { NormalizeMode, PageDimensions, PageOrientation } from '../types';

export interface SizePreset {
    id: string;
    label: string;
    /** Base portrait width in PDF points (1 inch = 72 points). */
    width: number;
    /** Base portrait height in PDF points (1 inch = 72 points). */
    height: number;
}

export const SIZE_PRESETS: SizePreset[] = [
    { id: 'a4', label: 'A4 (210 × 297 mm)', width: 595.28, height: 841.89 },
    { id: 'a3', label: 'A3 (297 × 420 mm)', width: 841.89, height: 1190.55 },
    { id: 'a5', label: 'A5 (148 × 210 mm)', width: 419.53, height: 595.28 },
    { id: 'letter', label: 'US Letter (8.5 × 11 in)', width: 612, height: 792 },
    { id: 'legal', label: 'US Legal (8.5 × 14 in)', width: 612, height: 1008 },
    { id: 'f4', label: 'F4 / Folio (215 × 330 mm)', width: 609.45, height: 935.43 },
];

export const MAX_PDF_FILE_SIZE_BYTES = 150 * 1024 * 1024; // 150 MB

export interface PlacementRect {
    x: number;
    y: number;
    width: number;
    height: number;
}

/** Resolve target page dimensions in PDF points for a preset and orientation. */
export function resolveTargetDimensions(presetId: string, orientation: PageOrientation): PageDimensions {
    const preset = SIZE_PRESETS.find((p) => p.id === presetId) ?? SIZE_PRESETS[0];
    if (orientation === 'landscape') {
        return { width: preset.height, height: preset.width };
    }
    return { width: preset.width, height: preset.height };
}

/**
 * Compute where and how large a source page should be drawn inside a target page.
 * Returns coordinates in the same unit as inputs (PDF points for pdf-lib, or CSS px for preview).
 */
export function computePlacement(
    srcWidth: number,
    srcHeight: number,
    targetWidth: number,
    targetHeight: number,
    mode: NormalizeMode,
): PlacementRect {
    if (srcWidth <= 0 || srcHeight <= 0 || targetWidth <= 0 || targetHeight <= 0) {
        return { x: 0, y: 0, width: Math.max(0, targetWidth), height: Math.max(0, targetHeight) };
    }

    if (mode === 'stretch') {
        return { x: 0, y: 0, width: targetWidth, height: targetHeight };
    }

    if (mode === 'center') {
        return {
            x: (targetWidth - srcWidth) / 2,
            y: (targetHeight - srcHeight) / 2,
            width: srcWidth,
            height: srcHeight,
        };
    }

    const scale =
        mode === 'fill'
            ? Math.max(targetWidth / srcWidth, targetHeight / srcHeight)
            : Math.min(targetWidth / srcWidth, targetHeight / srcHeight);

    const width = srcWidth * scale;
    const height = srcHeight * scale;

    return {
        x: (targetWidth - width) / 2,
        y: (targetHeight - height) / 2,
        width,
        height,
    };
}

/** Validate that a dropped or selected File is a PDF (handles empty MIME types). */
export function isValidPdfFile(file: Pick<File, 'name' | 'type'>): boolean {
    if (file.type === 'application/pdf') return true;
    return file.name.toLowerCase().endsWith('.pdf');
}

/** Build a clean output filename for the normalized PDF. */
export function buildNormalizedFilename(originalName: string): string {
    const base = originalName.replace(/\.pdf$/i, '');
    return `${base || 'document'}-normalized.pdf`;
}

/** Format byte size for human display. */
export function formatBytes(bytes: number): string {
    if (bytes < 1024) return `${bytes} B`;
    if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
    return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}
