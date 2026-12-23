'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { track } from '@/lib/analytics';

export type BatchStatus = 'idle' | 'queued' | 'processing' | 'done' | 'error' | 'cancelled';

export interface BatchItem<R> {
    id: string;
    file: File;
    status: BatchStatus;
    /** 0 to 100, only when the job reports it */
    progress: number;
    result?: R;
    error?: string;
}

export interface BatchJob {
    /** Files queued ahead of this one, in list order. */
    before: File[];
    signal: AbortSignal;
    report: (percent: number) => void;
}

interface BatchOptions {
    /** Files processed at the same time. Heavy jobs (video, AI models) should use 1. */
    concurrency?: number;
    /** Start each file as soon as it is added. Turn off when the result depends on settings the user is still choosing; call start() instead. */
    autoStart?: boolean;
}

let counter = 0;
const nextId = () => `batch-${++counter}`;

/**
 * A queue of files that are processed on this device, a few at a time, with no limit on how many or how big.
 * New files start as soon as they are added; one failed file never stops the others.
 */
export function useBatch<R>(
    process: (file: File, job: BatchJob) => Promise<R>,
    { concurrency = 2, autoStart = true }: BatchOptions = {},
) {
    const [items, setItems] = useState<BatchItem<R>[]>([]);
    const itemsRef = useRef<BatchItem<R>[]>([]);
    const controllers = useRef(new Map<string, AbortController>());
    const running = useRef(0);
    const processRef = useRef(process);
    const pumpRef = useRef<() => void>(() => undefined);
    useEffect(() => {
        processRef.current = process;
    }, [process]);

    const commit = useCallback((update: (all: BatchItem<R>[]) => BatchItem<R>[]) => {
        itemsRef.current = update(itemsRef.current);
        setItems(itemsRef.current);
    }, []);

    const patch = useCallback(
        (id: string, change: Partial<BatchItem<R>>) =>
            commit((all) => all.map((item) => (item.id === id ? { ...item, ...change } : item))),
        [commit],
    );

    const pump = useCallback(() => {
        while (running.current < concurrency) {
            const next = itemsRef.current.find((item) => item.status === 'queued');
            if (!next) return;
            // Read the order now: patching below replaces `next` in the list.
            const before = itemsRef.current.slice(0, itemsRef.current.indexOf(next)).map((item) => item.file);
            const controller = new AbortController();
            controllers.current.set(next.id, controller);
            running.current += 1;
            patch(next.id, { status: 'processing', progress: 0, error: undefined });
            processRef
                .current(next.file, {
                    before,
                    signal: controller.signal,
                    report: (percent) => patch(next.id, { progress: Math.max(0, Math.min(100, Math.round(percent))) }),
                })
                .then((result) => {
                    if (!controller.signal.aborted) patch(next.id, { status: 'done', progress: 100, result });
                })
                .catch((cause: unknown) => {
                    if (controller.signal.aborted) return;
                    patch(next.id, {
                        status: 'error',
                        error:
                            cause instanceof Error && cause.message
                                ? cause.message
                                : 'This file could not be processed.',
                    });
                })
                .finally(() => {
                    controllers.current.delete(next.id);
                    running.current -= 1;
                    pumpRef.current();
                });
        }
    }, [concurrency, patch]);
    useEffect(() => {
        pumpRef.current = pump;
    }, [pump]);

    const add = useCallback(
        (files: File[]) => {
            if (files.length === 0) return;
            commit((all) => [
                ...all,
                ...files.map((file): BatchItem<R> => ({
                    id: nextId(),
                    file,
                    status: autoStart ? 'queued' : 'idle',
                    progress: 0,
                })),
            ]);
            if (autoStart) pump();
        },
        [autoStart, commit, pump],
    );

    /** Runs every file that is not running now, with whatever settings are current. */
    const start = useCallback(() => {
        commit((all) =>
            all.map((item) =>
                item.status === 'processing'
                    ? item
                    : { ...item, status: 'queued', progress: 0, result: undefined, error: undefined },
            ),
        );
        pump();
    }, [commit, pump]);

    /** Runs the files that were added before they could start. */
    const startIdle = useCallback(() => {
        commit((all) => all.map((item) => (item.status === 'idle' ? { ...item, status: 'queued' } : item)));
        pump();
    }, [commit, pump]);

    /** Drops finished results, for when settings changed and they no longer match. */
    const reset = useCallback(
        () =>
            commit((all) =>
                all.map((item) =>
                    item.status === 'done' || item.status === 'error' || item.status === 'cancelled'
                        ? { ...item, status: 'idle', progress: 0, result: undefined, error: undefined }
                        : item,
                ),
            ),
        [commit],
    );

    const cancelOne = useCallback(
        (id: string) => {
            controllers.current.get(id)?.abort();
            patch(id, { status: 'cancelled', progress: 0 });
        },
        [patch],
    );

    const remove = useCallback(
        (id: string) => {
            controllers.current.get(id)?.abort();
            commit((all) => all.filter((item) => item.id !== id));
        },
        [commit],
    );

    const retry = useCallback(
        (id: string) => {
            patch(id, { status: 'queued', progress: 0, error: undefined });
            pump();
        },
        [patch, pump],
    );

    const cancelAll = useCallback(() => {
        controllers.current.forEach((controller) => controller.abort());
        commit((all) =>
            all.map((item) =>
                item.status === 'queued' || item.status === 'processing'
                    ? { ...item, status: 'cancelled', progress: 0 }
                    : item,
            ),
        );
    }, [commit]);

    const clear = useCallback(() => {
        controllers.current.forEach((controller) => controller.abort());
        commit(() => []);
    }, [commit]);

    useEffect(() => {
        const live = controllers.current;
        return () => live.forEach((controller) => controller.abort());
    }, []);

    const isBusy = items.some((item) => item.status === 'queued' || item.status === 'processing');
    useEffect(() => {
        if (!isBusy) return;
        return () => {
            const count = (status: BatchStatus) => itemsRef.current.filter((item) => item.status === status).length;
            const files = itemsRef.current.length;
            if (files === 0) return;
            track('batch_finished', {
                files,
                done: count('done'),
                failed: count('error'),
                cancelled: count('cancelled'),
            });
        };
    }, [isBusy]);

    const idleCount = items.filter((item) => item.status === 'idle').length;
    const done = items.filter((item) => item.status === 'done');

    return { items, add, start, startIdle, reset, remove, retry, cancelOne, cancelAll, clear, isBusy, idleCount, done };
}
