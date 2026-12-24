'use client';

import { PDFCompressor } from '@/features/pdf-compressor';

export function PDFCompressorClient({ presetKb }: { presetKb?: number }) {
    return <PDFCompressor presetKb={presetKb} />;
}
