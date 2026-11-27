import type { PlacedBox } from './placement/geometry';
import type { SignatureImage } from './lib/signature-image';

export const SIGN_MODES = ['draw', 'type', 'upload'] as const;

export type SignMode = (typeof SIGN_MODES)[number];

export interface PDFSignature extends PlacedBox, SignatureImage {
    id: string;
    pageIndex: number;
    type: SignMode;
}
