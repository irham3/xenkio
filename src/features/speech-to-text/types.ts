import type { WhisperModelId } from './constants';

export type WhisperRequest =
    | { type: 'load'; model: WhisperModelId }
    | { type: 'transcribe'; model: WhisperModelId; audio: Float32Array; language: string };

export interface TranscriptChunk {
    start: number;
    end: number;
    text: string;
}

export type WhisperResponse =
    | { type: 'progress'; file: string; loaded: number; total: number }
    | { type: 'ready'; device: 'webgpu' | 'wasm' }
    | { type: 'transcribing'; done: number; total: number }
    | { type: 'result'; text: string; chunks: TranscriptChunk[] }
    | { type: 'error'; error: string };
