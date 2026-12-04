import type { WhisperModelId } from './constants';

export interface SpeechRecognition extends EventTarget {
    continuous: boolean;
    interimResults: boolean;
    lang: string;
    start(): void;
    stop(): void;
    abort(): void;
    onstart: (event: Event) => void;
    onresult: (event: SpeechRecognitionEvent) => void;
    onerror: (event: SpeechRecognitionErrorEvent) => void;
    onend: () => void;
}

export interface SpeechRecognitionEvent extends Event {
    results: SpeechRecognitionResultList;
    resultIndex: number;
}

export interface SpeechRecognitionResultList {
    length: number;
    item(index: number): SpeechRecognitionResult;
    [index: number]: SpeechRecognitionResult;
}

export interface SpeechRecognitionResult {
    isFinal: boolean;
    length: number;
    item(index: number): SpeechRecognitionAlternative;
    [index: number]: SpeechRecognitionAlternative;
}

export interface SpeechRecognitionAlternative {
    transcript: string;
    confidence: number;
}

export interface SpeechRecognitionErrorEvent extends Event {
    error: string;
    message: string;
}

// Global window interface extension
declare global {
    interface Window {
        SpeechRecognition: {
            new(): SpeechRecognition;
        };
        webkitSpeechRecognition: {
            new(): SpeechRecognition;
        };
    }
}

export type SpeechToTextState = {
    isListening: boolean;
    transcript: string;
    interimTranscript: string;
    error: string | null;
    isSupported: boolean;
};

export type SpeechToTextOptions = {
    lang?: string;
    continuous?: boolean;
    interimResults?: boolean;
};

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
