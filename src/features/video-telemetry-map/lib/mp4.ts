import { createFile, MP4BoxBuffer, type Movie } from 'mp4box';
import { parseGpmf } from './gpmf';
import { parseText } from './parse';
import type { Sample } from './telemetry';

const CHUNK_BYTES = 4 * 1024 * 1024;
const utf8 = new TextDecoder();

/** Timed-text samples usually start with a 2-byte length. */
function decodeText(data: Uint8Array): string {
    if (data.byteLength >= 2) {
        const length = (data[0] << 8) | data[1];
        if (length > 0 && length + 2 <= data.byteLength) return utf8.decode(data.subarray(2, 2 + length));
    }
    return utf8.decode(data);
}

/** GoPro's metadata track first, then subtitles (DJI), then any other metadata track. */
function findTrack(movie: Movie) {
    const gopro = movie.tracks.find((track) => track.codec.includes('gpmd'));
    const text =
        movie.subtitleTracks?.[0] ??
        movie.tracks.find((track) => /tx3g|subt|sbtl|text|wvtt|stpp/i.test(track.codec)) ??
        movie.metadataTracks?.[0];
    const track = gopro ?? text;
    return track ? { id: track.id, isGopro: Boolean(gopro) } : null;
}

/**
 * Reads the telemetry track of an MP4 or MOV file in 4 MB slices, so large videos do not
 * have to fit in memory. Resolves to null when the file has no such track.
 */
export async function readMp4Telemetry(
    file: File,
    signal: AbortSignal,
    onProgress: (percent: number) => void,
): Promise<Sample[] | null> {
    const mp4 = createFile();
    // GoPro writes a `©xyz` box that mp4box otherwise treats as corrupt, losing the whole index.
    mp4.allowInvalidBoxTypes = true;
    const samples: Sample[] = [];
    let ready = false;
    let track: ReturnType<typeof findTrack> = null;

    mp4.onReady = (movie) => {
        ready = true;
        track = findTrack(movie);
        if (!track) return;
        mp4.setExtractionOptions(track.id, undefined, { nbSamples: 1000 });
        mp4.start();
    };
    mp4.onSamples = (id, _user, batch) => {
        for (const sample of batch) {
            if (!sample.data) continue;
            const time = sample.cts / sample.timescale;
            if (track?.isGopro) {
                samples.push(...parseGpmf(sample.data, time, sample.duration / sample.timescale));
            } else {
                const parsed = parseText(decodeText(sample.data), time);
                if (parsed) samples.push(parsed);
            }
        }
        const last = batch[batch.length - 1];
        if (last) mp4.releaseUsedSamples(id, last.number + 1);
    };

    let offset = 0;
    let jumped = false;
    let restarted = false;
    while (offset < file.size) {
        signal.throwIfAborted();
        const end = Math.min(offset + CHUNK_BYTES, file.size);
        const buffer = await file.slice(offset, end).arrayBuffer();
        signal.throwIfAborted();
        const wanted = mp4.appendBuffer(MP4BoxBuffer.fromArrayBuffer(buffer, offset));
        if (ready && !track) return null;

        if (!ready && wanted > end && wanted < file.size) {
            // The index is at the end of the file: skip ahead to it.
            jumped = true;
            offset = wanted;
        } else if (ready && jumped && !restarted) {
            // The index is known now, so go back for the media data.
            restarted = true;
            offset = 0;
        } else {
            offset = end;
        }
        onProgress(Math.min(99, Math.round((offset / file.size) * 100)));
    }
    mp4.flush();
    // A metadata track nothing could be read from is as good as none.
    return samples.length > 0 ? samples : null;
}
