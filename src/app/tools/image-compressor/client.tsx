'use client';

import { ImageCompressor } from '@/features/image-compressor/components/image-compressor';

export function ImageCompressorClient({ presetKb }: { presetKb?: number }) {
    return <ImageCompressor presetKb={presetKb} />;
}
