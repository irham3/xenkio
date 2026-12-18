import { sampleTimes } from './signals';

const SAMPLE_WIDTH = 64;
const CANNOT_READ =
    'This browser cannot play the video, so the motion cannot be measured. Try another browser or video.';

function waitFor(video: HTMLVideoElement, done: 'seeked' | 'loadeddata', signal: AbortSignal): Promise<void> {
    return new Promise((resolve, reject) => {
        const finish = (settle: () => void) => {
            video.removeEventListener(done, onDone);
            video.removeEventListener('error', onError);
            signal.removeEventListener('abort', onAbort);
            settle();
        };
        const onDone = () => finish(resolve);
        const onError = () => finish(() => reject(new Error(CANNOT_READ)));
        const onAbort = () => finish(() => reject(signal.reason));
        video.addEventListener(done, onDone);
        video.addEventListener('error', onError);
        signal.addEventListener('abort', onAbort);
    });
}

async function seek(video: HTMLVideoElement, time: number, signal: AbortSignal): Promise<void> {
    if (Math.abs(video.currentTime - time) < 0.001) return;
    const landed = waitFor(video, 'seeked', signal);
    video.currentTime = time;
    await landed;
}

function lumaOf(pixels: Uint8ClampedArray): Uint8Array {
    const luma = new Uint8Array(pixels.length / 4);
    for (let i = 0; i < luma.length; i++) {
        luma[i] = 0.299 * pixels[i * 4] + 0.587 * pixels[i * 4 + 1] + 0.114 * pixels[i * 4 + 2];
    }
    return luma;
}

function meanDifference(a: Uint8Array, b: Uint8Array): number {
    let sum = 0;
    for (let i = 0; i < a.length; i++) sum += Math.abs(a[i] - b[i]);
    return sum / a.length / 255;
}

/**
 * Takes a small picture every `step` seconds and returns how much each differs from the one before it
 * (the first is 0), as a share of full brightness.
 */
export async function measureMotion(
    url: string,
    duration: number,
    step: number,
    onProgress: (done: number) => void,
    signal: AbortSignal,
): Promise<number[]> {
    const video = document.createElement('video');
    video.muted = true;
    video.playsInline = true;
    video.preload = 'auto';
    try {
        const loaded = waitFor(video, 'loadeddata', signal);
        video.src = url;
        await loaded;
        const canvas = document.createElement('canvas');
        canvas.width = SAMPLE_WIDTH;
        canvas.height = Math.max(1, Math.round((SAMPLE_WIDTH * video.videoHeight) / Math.max(1, video.videoWidth)));
        const context = canvas.getContext('2d', { willReadFrequently: true });
        if (!context) throw new Error(CANNOT_READ);

        const times = sampleTimes(duration, step);
        const differences: number[] = [];
        let previous: Uint8Array | null = null;
        for (const [index, time] of times.entries()) {
            signal.throwIfAborted();
            await seek(video, Math.min(time, Math.max(0, duration - 0.05)), signal);
            context.drawImage(video, 0, 0, canvas.width, canvas.height);
            const luma = lumaOf(context.getImageData(0, 0, canvas.width, canvas.height).data);
            differences.push(previous ? meanDifference(previous, luma) : 0);
            previous = luma;
            onProgress((index + 1) / times.length);
        }
        return differences;
    } finally {
        video.removeAttribute('src');
        video.load();
    }
}
