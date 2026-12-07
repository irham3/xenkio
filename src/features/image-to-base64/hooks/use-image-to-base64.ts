import { useBatch } from '@/hooks/use-batch';
import { convertImage } from '../lib/base64-utils';
import type { ImageToBase64Result } from '../types';

/** Encodes any number of images, two at a time, as soon as they are added. */
export function useImageToBase64() {
    return useBatch<ImageToBase64Result>(convertImage, { concurrency: 2 });
}
