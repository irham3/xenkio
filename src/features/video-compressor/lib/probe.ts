import { ALL_FORMATS, Input } from 'mediabunny';
import { DriveImportError } from '@/lib/drive-import';
import { SourceInfo } from '../types';
import { VideoInput } from './inputs';

const UNREADABLE = 'This video could not be read. Try a different file.';

/** Reads duration and dimensions without decoding anything. Throws an Error with a user-facing message. */
export async function probeVideo(video: VideoInput): Promise<SourceInfo> {
    const input = new Input({ source: video.open(), formats: ALL_FORMATS });
    try {
        const [track, duration] = await Promise.all([input.getPrimaryVideoTrack(), input.computeDuration()]).catch(
            (err: unknown) => {
                // Drive problems (access, quota) are shown as they are; anything else means the file is not a video
                throw err instanceof DriveImportError ? err : new Error(UNREADABLE);
            },
        );
        if (!track) throw new Error('This file has no video track.');
        if (!Number.isFinite(duration) || duration <= 0) throw new Error(UNREADABLE);
        return { size: video.size, duration, width: track.displayWidth, height: track.displayHeight };
    } finally {
        input.dispose();
    }
}
