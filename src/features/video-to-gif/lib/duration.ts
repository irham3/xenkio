/** Reads a video's duration, working around MediaRecorder WebM files that report Infinity. */
function readDuration(url: string): Promise<number> {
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
                const d = el.duration;
                done(() => resolve(d));
                return;
            }
            // Seeking far past the end forces the browser to compute the real duration
            el.ondurationchange = () => {
                if (Number.isFinite(el.duration) && el.duration > 0) {
                    const d = el.duration;
                    done(() => resolve(d));
                }
            };
            el.currentTime = Number.MAX_SAFE_INTEGER;
        };
        el.onerror = () => done(() => reject(new Error('Unreadable video')));
        const timeoutId = window.setTimeout(() => done(() => reject(new Error('Timed out reading video'))), 15000);
        el.src = url;
    });
}

/** Duration in seconds of a video file, without loading it into memory. */
export async function readFileDuration(file: File): Promise<number> {
    const url = URL.createObjectURL(file);
    try {
        return await readDuration(url);
    } finally {
        URL.revokeObjectURL(url);
    }
}
