/** Runs one encrypt or decrypt job, output by output. Used inside the worker and by the tests. */
import { makeZip, predictLength } from 'client-zip';
import { DAMAGED_MESSAGE, decrypt, describeOpenError, encrypt, type Key, type Lock, type Sized } from './age';
import { uniqueNames } from './names';

export interface Output {
    name: string;
    /** Several files, or `zip`, are packed into one ZIP before encrypting. */
    files: Blob[];
    names: string[];
    zip: boolean;
    /** A file on disk to write into; without it the result comes back as a Blob. */
    target?: FileSystemFileHandle;
}

export type Job = { outputs: Output[] } & ({ mode: 'encrypt'; lock: Lock } | { mode: 'decrypt'; key: Key });

export type JobEvent =
    | { type: 'progress'; done: number; total: number }
    | { type: 'output'; index: number; size: number; blob?: Blob }
    | { type: 'failed'; index: number; message: string };

function source({ files, names, zip }: Output): Sized {
    if (!zip) return { stream: files[0].stream(), size: files[0].size };
    const unique = uniqueNames(names);
    const entries = files.map((file, i) => ({ name: unique[i], input: file }));
    return {
        stream: makeZip(entries),
        size: Number(predictLength(files.map((file, i) => ({ name: unique[i], size: file.size })))),
    };
}

const counted = (input: Sized, add: (bytes: number) => void): Sized => ({
    size: input.size,
    stream: input.stream.pipeThrough(
        new TransformStream<Uint8Array, Uint8Array>({
            transform(chunk, controller) {
                add(chunk.byteLength);
                controller.enqueue(chunk);
            },
        }),
    ),
});

const OUT_OF_MEMORY = {
    encrypt:
        'This browser ran out of memory while holding the result. Use Chrome or Edge, which save straight to disk.',
    decrypt:
        'This browser ran out of memory while holding the result. Use Chrome or Edge, or the age command line tool.',
};

/** Passes a stream on and notes whether it was the stream itself, not the writing, that failed. */
function watched(stream: ReadableStream<Uint8Array>, failed: () => void): ReadableStream<Uint8Array> {
    const reader = stream.getReader();
    return new ReadableStream({
        async pull(controller) {
            try {
                const { done, value } = await reader.read();
                if (done) controller.close();
                else controller.enqueue(value);
            } catch (error) {
                failed();
                throw error;
            }
        },
        cancel: (reason) => reader.cancel(reason),
    });
}

function writeError(error: unknown): string | null {
    const name = error instanceof DOMException ? error.name : '';
    if (name === 'QuotaExceededError') return 'There is not enough free disk space. Free some space and try again.';
    if (name === 'NotAllowedError') return 'The browser was not allowed to write there. Choose another folder.';
    if (name === 'NotReadableError' || name === 'NotFoundError') {
        return 'A chosen file could not be read. It may have been moved or changed; add it again.';
    }
    return null;
}

export async function runJob(job: Job, emit: (event: JobEvent) => void): Promise<void> {
    const sources = job.outputs.map(source);
    const total = sources.reduce((sum, item) => sum + item.size, 0);
    let done = 0;
    let reported = 0;
    // At most about 200 messages for a run, however many chunks it has.
    const step = Math.max(total / 200, 1);
    const add = (bytes: number) => {
        done += bytes;
        if (done - reported >= step || done >= total) {
            reported = done;
            emit({ type: 'progress', done, total });
        }
    };

    for (const [index, output] of job.outputs.entries()) {
        const input = counted(sources[index], add);
        let result: Sized;
        try {
            result = job.mode === 'encrypt' ? await encrypt(input, job.lock) : await decrypt(input, job.key);
        } catch (error) {
            const message =
                job.mode === 'decrypt'
                    ? describeOpenError(error, job.key.kind)
                    : 'Could not encrypt. Check the passphrase or public keys and try again.';
            emit({ type: 'failed', index, message: writeError(error) ?? message });
            continue;
        }
        let sourceFailed = false;
        const stream = watched(result.stream, () => (sourceFailed = true));
        try {
            if (output.target) {
                // pipeTo aborts the writable on any error, so a half-checked file is never committed.
                await stream.pipeTo(await output.target.createWritable());
                emit({ type: 'output', index, size: result.size });
            } else {
                const blob = await new Response(stream).blob();
                emit({ type: 'output', index, size: blob.size, blob });
            }
        } catch (error) {
            // A failing source means a damaged file when decrypting; anything else is the disk or memory.
            const fallback =
                sourceFailed && job.mode === 'decrypt'
                    ? DAMAGED_MESSAGE
                    : output.target
                      ? 'Could not write the file. Check the free disk space and try again.'
                      : OUT_OF_MEMORY[job.mode];
            emit({ type: 'failed', index, message: writeError(error) ?? fallback });
        }
    }
}
