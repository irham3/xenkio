const FLUSH_BYTES = 4 * 1024 * 1024;

/** Writes received chunks to a file on disk in large batches, so a big file never sits in memory. */
export class DiskSink {
    private pending: ArrayBuffer[] = [];
    private pendingBytes = 0;
    private queue: Promise<void> = Promise.resolve();
    private failure: unknown = null;

    private constructor(
        private readonly handle: FileSystemFileHandle,
        private readonly writable: FileSystemWritableFileStream,
    ) {}

    static async open(handle: FileSystemFileHandle): Promise<DiskSink> {
        return new DiskSink(handle, await handle.createWritable());
    }

    push(chunk: ArrayBuffer): void {
        this.pending.push(chunk);
        this.pendingBytes += chunk.byteLength;
        if (this.pendingBytes >= FLUSH_BYTES) this.flush();
    }

    private flush(): void {
        if (this.pending.length === 0) return;
        const batch = new Blob(this.pending);
        this.pending = [];
        this.pendingBytes = 0;
        this.queue = this.queue.then(async () => {
            if (this.failure) return;
            try {
                await this.writable.write(batch);
            } catch (error) {
                this.failure = error;
            }
        });
    }

    /** Writes what is left, closes the file and returns it as a File backed by the disk. */
    async finish(): Promise<File> {
        this.flush();
        await this.queue;
        if (this.failure) throw this.failure;
        await this.writable.close();
        return this.handle.getFile();
    }

    async abort(): Promise<void> {
        this.pending = [];
        await this.queue;
        await this.writable.abort().catch(() => undefined);
    }
}
