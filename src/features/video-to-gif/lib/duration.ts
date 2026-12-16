export interface VideoInfo {
    /** Seconds. */
    duration: number;
    width: number;
    height: number;
}

/** Reads a video's duration and size, working around MediaRecorder WebM files that report Infinity. */
function readInfo(url: string): Promise<VideoInfo> {
    return new Promise((resolve, reject) => {
        const el = document.createElement('video');
        el.preload = 'metadata';
        el.muted = true;
        const done = (fn: () => void) => {
            window.clearTimeout(timeoutId);
            el.onloadedmetadata = null;
            el.ondurationchange = null;
            el.onerror = null;
            el.removeAttribute('src');
            el.load();
            fn();
        };
        el.onloadedmetadata = () => {
            if (Number.isFinite(el.duration) && el.duration > 0) {
                const info = { duration: el.duration, width: el.videoWidth, height: el.videoHeight };
                done(() => resolve(info));
                return;
            }
            // Seeking far past the end forces the browser to compute the real duration
            el.ondurationchange = () => {
                if (Number.isFinite(el.duration) && el.duration > 0) {
                    const info = { duration: el.duration, width: el.videoWidth, height: el.videoHeight };
                    done(() => resolve(info));
                }
            };
            el.currentTime = Number.MAX_SAFE_INTEGER;
        };
        el.onerror = () => done(() => reject(new Error('Unreadable video')));
        const timeoutId = window.setTimeout(() => done(() => reject(new Error('Timed out reading video'))), 15000);
        el.src = url;
    });
}

/** Duration and size of a video file, without loading it into memory. */
export async function readFileInfo(file: File): Promise<VideoInfo> {
    const url = URL.createObjectURL(file);
    try {
        return await readInfo(url);
    } finally {
        URL.revokeObjectURL(url);
    }
}

/** Duration in seconds of a video file. */
export const readFileDuration = async (file: File): Promise<number> => (await readFileInfo(file)).duration;
