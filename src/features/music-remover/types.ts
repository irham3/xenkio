export type MusicRemoverModelId = 'gtcrn' | 'kimvocal_fp16' | 'kimvocal' | 'vocft';

export type BackendMode = 'webgpu' | 'wasm';

export type ExportFormat = 'wav' | 'mp4';

export type QueueStatus = 'idle' | 'processing' | 'done' | 'error';

export type AbMode = 'clean' | 'orig';

export interface ModelSpec {
    id: MusicRemoverModelId;
    label: string;
    description: string;
    sampleRate: 16000 | 44100;
    channels: 1 | 2;
    compensate: number;
    sizeLabel: string;
    approxBytes: number;
    localPath?: string;
    url?: string;
    cacheKey?: string;
}

export interface TrimRange {
    startSec: number;
    endSec: number | null;
}

export interface SeparationResult {
    file: File;
    isVideo: boolean;
    sampleRate: number;
    durationSec: number;
    provider: string;
    modelId: MusicRemoverModelId;
    isQuickPreview15: boolean;
    trim: TrimRange;
    originalChannels: Float32Array[];
    cleanChannels: Float32Array[];
    cleanAudioWavBlob: Blob;
    originalAudioWavBlob: Blob;
    cleanVideoBlob: Blob | null;
}

export interface QueueItem {
    id: string;
    file: File;
    status: QueueStatus;
    progress: number;
    statusText: string;
    durationSec: number | null;
    result: SeparationResult | null;
    error?: string;
}

export interface WorkerProcessRequest {
    type: 'PROCESS';
    modelKey: MusicRemoverModelId;
    backendMode: BackendMode;
    channels: Float32Array[];
    origin: string;
}

export interface WorkerCancelRequest {
    type: 'CANCEL';
}

export type WorkerRequest = WorkerProcessRequest | WorkerCancelRequest;

export type WorkerResponse =
    | { type: 'STATUS'; text: string }
    | { type: 'PROGRESS'; percent: number; stepDone: number; stepTotal: number; text: string }
    | { type: 'DONE'; channels: Float32Array[]; sampleRate: number; provider: string }
    | { type: 'ERROR'; error: string };
