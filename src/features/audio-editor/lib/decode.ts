import { ALL_FORMATS, BlobSource, Input } from 'mediabunny';
import { MissingDownloadError } from '@/lib/downloads';
import { extractWithEngine, type EngineJob } from './engine';
import { frameCount, type Pcm } from './pcm';

/** Files above this are not read whole into memory; ffmpeg reads them in parts instead. */
const BROWSER_DECODE_LIMIT = 400 * 1024 * 1024;

const DEFAULT_RATE = 48_000;

export class AudioReadError extends Error {}

/** Past this many samples (4 bytes each) a failed decode is most likely out of memory, not a bad file. */
const MEMORY_SUSPECT_SAMPLES = 100_000_000;

function outOfMemory(samples: number): AudioReadError {
    const size = ((samples * 4) / 1024 ** 3).toFixed(1);
    return new AudioReadError(
        `This sound needs about ${size} GB of memory and the browser could not provide it. Close other tabs, or cut the file into shorter parts first.`,
    );
}
const NO_AUDIO = new AudioReadError('This file has no sound track to edit.');
const UNREADABLE = new AudioReadError(
    'This file could not be read. It may be damaged or use a codec this browser lacks; convert it to a common format such as MP4, MP3 or WAV first.',
);

interface Probe {
    sampleRate: number;
    channels: number;
    duration: number;
}

/** Sample rate, channels and length from the container, without decoding. Null when the container is unknown. */
async function probe(file: File): Promise<Probe | null> {
    const input = new Input({ source: new BlobSource(file), formats: ALL_FORMATS });
    try {
        const track = await input.getPrimaryAudioTrack();
        if (!track) throw NO_AUDIO;
        const duration = await input.computeDuration().catch(() => 0);
        return { sampleRate: track.sampleRate, channels: track.numberOfChannels, duration };
    } catch (err) {
        if (err === NO_AUDIO) throw err;
        return null;
    } finally {
        input.dispose();
    }
}

/** Mixes surround sound down to stereo the way the browser plays it. */
async function toStereo(buffer: AudioBuffer): Promise<AudioBuffer> {
    const context = new OfflineAudioContext(2, buffer.length, buffer.sampleRate);
    const source = new AudioBufferSourceNode(context, { buffer });
    source.connect(context.destination);
    source.start();
    return context.startRendering();
}

async function decodeInBrowser(file: File, sampleRate: number): Promise<Pcm | null> {
    try {
        const context = new OfflineAudioContext(1, 1, sampleRate);
        let buffer = await context.decodeAudioData(await file.arrayBuffer());
        if (buffer.numberOfChannels > 2) buffer = await toStereo(buffer);
        const channels = Array.from({ length: buffer.numberOfChannels }, (_, i) => buffer.getChannelData(i));
        return { sampleRate: buffer.sampleRate, channels };
    } catch {
        return null;
    }
}

/**
 * Decodes the sound of an audio or video file to samples at `sampleRate` (the file's own rate when null). Tries
 * the browser's decoder first and falls back to ffmpeg. Throws an `AudioReadError` with a message for the person.
 */
export async function decodeFile(file: File, sampleRate: number | null, job: EngineJob): Promise<Pcm> {
    const info = await probe(file);
    job.signal.throwIfAborted();
    const rate = sampleRate ?? info?.sampleRate ?? DEFAULT_RATE;
    const channels = Math.min(2, info?.channels ?? 2);

    let pcm = file.size <= BROWSER_DECODE_LIMIT ? await decodeInBrowser(file, rate) : null;
    job.signal.throwIfAborted();
    if (!pcm) {
        try {
            pcm = await extractWithEngine(file, sampleRate ?? info?.sampleRate ?? null, job);
        } catch (err) {
            // A missing engine is not a bad file: the person is offered the download.
            if (job.signal.aborted || err instanceof MissingDownloadError) throw err;
            console.error('Audio decode failed', err);
            const samples = info ? info.duration * rate * channels : 0;
            throw samples > MEMORY_SUSPECT_SAMPLES || err instanceof RangeError ? outOfMemory(samples) : UNREADABLE;
        }
    }
    if (frameCount(pcm) === 0) throw NO_AUDIO;
    return pcm;
}
