'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { chooseDestination, type Destination } from '../lib/destination';
import type { Job, Output } from '../lib/job';
import type { WorkerMessage } from '../lib/job.worker';

export type PlannedOutput = Omit<Output, 'target'>;

// `Job` is a union, so `Omit` has to be applied to each of its members.
export type Plan = Job extends infer J
    ? J extends Job
        ? Omit<J, 'outputs'> & { outputs: PlannedOutput[] }
        : never
    : never;

export interface Result {
    name: string;
    size: number;
    /** Absent when the file was written straight to disk. */
    blob?: Blob;
}

interface State {
    status: 'idle' | 'running' | 'finished';
    done: number;
    total: number;
    results: Result[];
    errors: { index: number; name: string; message: string }[];
}

const IDLE: State = { status: 'idle', done: 0, total: 0, results: [], errors: [] };
const CRASHED = 'The work stopped unexpectedly. The file may be too large for this browser’s memory.';

export function useCryptoJob() {
    const [state, setState] = useState<State>(IDLE);
    const stopRef = useRef<(() => void) | null>(null);
    const runRef = useRef(0);
    const choosingRef = useRef(false);

    const reset = useCallback(() => {
        runRef.current++;
        stopRef.current?.();
        stopRef.current = null;
        setState(IDLE);
    }, []);

    useEffect(() => () => stopRef.current?.(), []);

    /** Call straight from a click: the save dialog needs it. */
    const run = useCallback(
        async (plan: Plan) => {
            // A second click while the save dialog is open must not start another run.
            if (choosingRef.current) return;
            choosingRef.current = true;
            reset();
            const id = runRef.current;
            const destination = await chooseDestination(plan.outputs.map((output) => output.name)).finally(
                () => (choosingRef.current = false),
            );
            if (!destination || id !== runRef.current) return;
            const outputs = plan.outputs.map((output, i) => ({ ...output, target: destination.handles[i] }));
            setState({ ...IDLE, status: 'running' });
            stopRef.current = start({ ...plan, outputs }, destination, (change) => {
                if (id === runRef.current) setState(change);
            });
        },
        [reset],
    );

    return { ...state, run, reset };
}

/** Starts the worker and returns a function that stops it and cleans up unfinished files. */
function start(job: Job, destination: Destination, update: (change: (state: State) => State) => void) {
    // One worker per run, terminated afterwards, so keys do not stay in memory.
    const worker = new Worker(new URL('../lib/job.worker.ts', import.meta.url), { type: 'module' });
    const pending = new Set(job.outputs.keys());

    const stop = () => {
        worker.terminate();
        // Terminating drops unsaved writes; the empty placeholders go too.
        pending.forEach((index) => destination.discard(index).catch(() => {}));
        pending.clear();
    };
    // Errors name the file the person added; a ZIP has no single input, so it names the output.
    const label = (index: number) => {
        const output = job.outputs[index];
        return output.zip ? destination.names[index] : output.names[0];
    };
    const finish = (message?: string) => {
        const errors = message ? [...pending].map((index) => ({ index, name: label(index), message })) : [];
        stop();
        update((state) => ({ ...state, status: 'finished', errors: [...state.errors, ...errors] }));
    };

    worker.onmessage = ({ data }: MessageEvent<WorkerMessage>) => {
        if (data.type === 'progress') {
            update((state) => ({ ...state, done: data.done, total: data.total }));
        } else if (data.type === 'output') {
            pending.delete(data.index);
            const result = { name: destination.names[data.index], size: data.size, blob: data.blob };
            update((state) => ({ ...state, results: [...state.results, result] }));
        } else if (data.type === 'failed') {
            pending.delete(data.index);
            destination.discard(data.index).catch(() => {});
            const error = { index: data.index, name: label(data.index), message: data.message };
            update((state) => ({ ...state, errors: [...state.errors, error] }));
        } else {
            finish(data.type === 'crashed' ? CRASHED : undefined);
        }
    };
    worker.onerror = () => finish(CRASHED);
    worker.postMessage(job);
    return stop;
}
