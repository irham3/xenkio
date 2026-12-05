export type RecorderStatus = 'idle' | 'starting' | 'recording' | 'paused' | 'stopped';

export type RecordingFormat = 'webm' | 'mp4';

export interface RecorderSettings {
    format: RecordingFormat;
}

export interface RecorderResult {
    url: string;
    size: number;
    duration: number;
    fileName: string;
    format: string;
}

export const DEFAULT_SETTINGS: RecorderSettings = {
    format: 'webm',
};
