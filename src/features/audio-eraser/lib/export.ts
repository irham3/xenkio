import { encodeAudio, type EngineJob } from '@/features/audio-editor/lib/engine';
import { encodeWav } from '@/features/audio-editor/lib/wav';
import { remuxVideoWithAudio } from '@/features/music-remover/lib/media';
import type { ExportKind, Separation } from '../types';
import { fitPeak, mixLayers } from './layers';

export interface Exported {
    blob: Blob;
    name: string;
    /** How far the volume was lowered to keep the mix from distorting. */
    loweredDb: number;
}

const MP3_KBPS = 192;

/** The layers at the chosen volumes as a WAV or MP3, or as the original video with this sound in place of its own. */
export async function exportMix(
    separation: Separation,
    gains: number[],
    kind: ExportKind,
    file: File,
    job: EngineJob,
): Promise<Exported> {
    const channels = mixLayers(separation.layers, gains);
    const loweredDb = fitPeak(channels);
    const base = file.name.replace(/\.[^/.]+$/, '') || 'audio';
    const pcm = { sampleRate: separation.sampleRate, channels };

    if (kind === 'video') {
        const blob = await remuxVideoWithAudio(file, channels, separation.sampleRate, null);
        return { blob, name: `${base}-remixed.mp4`, loweredDb };
    }
    if (kind === 'mp3') {
        return { blob: await encodeAudio(pcm, 'mp3', MP3_KBPS, job), name: `${base}-remixed.mp3`, loweredDb };
    }
    return { blob: encodeWav(pcm), name: `${base}-remixed.wav`, loweredDb };
}
