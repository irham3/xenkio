export type BgModelId = 'standard' | 'detailed';

export interface ProcessedImage {
    id: string;
    originalFile: File;
    originalUrl: string;
    resultUrl: string | null;
    resultBlob: Blob | null;
    /** The model behind the result on screen. */
    resultModel: BgModelId | null;
    /** What each model made, edits included, so changing back is instant. */
    results: Partial<Record<BgModelId, Blob>>;
    status: 'idle' | 'processing' | 'done' | 'error' | 'cancelled';
    error?: string;
}

export interface ModelStatus {
    modelId: BgModelId;
    isLoading: boolean;
    isReady: boolean;
    progress: number;
    device: 'webgpu' | 'wasm' | null;
    error: string | null;
}

export type WorkerRequest =
    { type: 'init'; modelId: BgModelId } | { type: 'process'; id: string; image: Blob; modelId: BgModelId };

export type WorkerResponse =
    | { type: 'progress'; progress: number }
    | { type: 'device'; device: 'webgpu' | 'wasm' }
    | { type: 'ready'; modelId: BgModelId }
    | { type: 'init-error'; error: string }
    | { type: 'complete'; id: string; modelId: BgModelId; result: Blob }
    | { type: 'process-error'; id: string; modelId: BgModelId; error: string };

export type BackgroundType = 'transparent' | 'color' | 'gradient' | 'image';
