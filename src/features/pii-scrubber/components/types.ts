import type { Rect } from '@/features/redact-pdf/lib/geometry';
import type { Kind } from '../lib/detect';

export interface Finding {
    id: string;
    kind: Kind;
    text: string;
    /** Hidden in the result. */
    on: boolean;
    page: number;
    rect: Rect;
}
