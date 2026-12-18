import { blendSubject, type BlendInput } from './blend';

export interface BlendRequest extends BlendInput {
    id: number;
}

export type BlendResponse = { id: number; pixels: Uint8ClampedArray<ArrayBuffer> } | { id: number; error: string };

self.onmessage = ({ data }: MessageEvent<BlendRequest>) => {
    try {
        const pixels = blendSubject(data);
        self.postMessage({ id: data.id, pixels } satisfies BlendResponse, { transfer: [pixels.buffer] });
    } catch (error) {
        self.postMessage({
            id: data.id,
            error: error instanceof Error ? error.message : 'The blend failed.',
        } satisfies BlendResponse);
    }
};
