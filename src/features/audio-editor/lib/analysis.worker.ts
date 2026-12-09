import { integratedLoudness } from './loudness';
import { computePeaks } from './peaks';

export interface AnalysisRequest {
    id: number;
    channels: Float32Array[];
    sampleRate: number;
}

export interface Analysis {
    peaks: Float32Array;
    /** Integrated loudness in LUFS, or null when it cannot be measured. */
    loudness: number | null;
}

self.onmessage = (event: MessageEvent<AnalysisRequest>) => {
    const { id, channels, sampleRate } = event.data;
    const analysis: Analysis = {
        peaks: computePeaks(channels),
        loudness: integratedLoudness(channels, sampleRate),
    };
    self.postMessage({ id, ...analysis }, { transfer: [analysis.peaks.buffer] });
};
