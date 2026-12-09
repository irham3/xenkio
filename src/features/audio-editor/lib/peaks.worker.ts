import { computePeaks } from './peaks';

interface PeaksRequest {
    id: number;
    channels: Float32Array[];
}

self.onmessage = (event: MessageEvent<PeaksRequest>) => {
    const { id, channels } = event.data;
    const peaks = computePeaks(channels);
    self.postMessage({ id, peaks }, { transfer: [peaks.buffer] });
};
