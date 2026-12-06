import { downscaleToPngDataUrl } from '@/lib/downscale-image';

const MAX_LOGO_EDGE = 512;

/** Stores the logo as a small PNG that jsPDF can embed and localStorage can hold. */
export function readLogo(file: File): Promise<string> {
    return downscaleToPngDataUrl(file, MAX_LOGO_EDGE);
}
