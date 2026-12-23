'use client';

import { useRouter } from 'next/navigation';
import { useCallback, useEffect, useRef, useSyncExternalStore } from 'react';
import { track } from '@/lib/analytics';
import { secondsSince } from '@/lib/analytics-props';

/** Wording of the confirm dialog, for guards that are not about work in progress. */
export interface LeaveCopy {
    title: string;
    description: string;
    leave: string;
    stay: string;
}

/** What happens when the user leaves while a tool is still working. */
interface PendingLeave {
    copy?: LeaveCopy;
    /** `guarded` is true when the guard's spare history entry is still in place. */
    go: (guarded: boolean) => void;
    stay?: () => void;
}

/** One entry per tool that is working right now; `cancel` stops its work. */
interface BusyEntry {
    cancel?: () => void;
    copy: () => LeaveCopy | undefined;
}

const busy = new Set<BusyEntry>();
const listeners = new Set<() => void>();
let pending: PendingLeave | null = null;
let leaving = false;

const emit = () => listeners.forEach((listener) => listener());
const subscribe = (listener: () => void) => {
    listeners.add(listener);
    return () => {
        listeners.delete(listener);
    };
};

/**
 * Marks the calling tool as busy while `working` is true. If the user tries to leave in that
 * time they are asked to keep waiting or cancel; `onCancel` should stop the work.
 */
export function useLeaveGuard(working: boolean, onCancel?: () => void, copy?: LeaveCopy) {
    const cancelRef = useRef(onCancel);
    const copyRef = useRef(copy);
    useEffect(() => {
        cancelRef.current = onCancel;
        copyRef.current = copy;
    });

    useEffect(() => {
        if (!working) return;
        const entry: BusyEntry = { cancel: () => cancelRef.current?.(), copy: () => copyRef.current };
        leaving = false;
        busy.add(entry);
        emit();
        // A guard with its own wording protects unsaved changes; it says nothing about work running.
        const isWork = copyRef.current === undefined;
        const started = performance.now();
        if (isWork) track('tool_work_started');
        return () => {
            busy.delete(entry);
            emit();
            if (isWork) track('tool_work_ended', { seconds: secondsSince(started), abandoned: leaving });
        };
    }, [working]);
}

export const useIsBusy = () =>
    useSyncExternalStore(
        subscribe,
        () => busy.size > 0,
        () => false,
    );
export const usePendingLeave = () =>
    useSyncExternalStore(
        subscribe,
        () => pending,
        () => null,
    );

/** Runs `go` right away, or after the user confirms when a tool is still working. */
export function requestLeave(go: (guarded: boolean) => void, stay?: () => void) {
    if (busy.size === 0) {
        go(false);
        return;
    }
    // Work in progress takes the default wording, so any such guard wins over a custom one.
    const copies = [...busy].map((entry) => entry.copy());
    pending = { go, stay, copy: copies.every(Boolean) ? copies[0] : undefined };
    emit();
}

/** The user chose to cancel the work and leave. */
export function confirmLeave() {
    const leave = pending;
    pending = null;
    busy.forEach((entry) => entry.cancel?.());
    busy.clear();
    leaving = true;
    emit();
    leave?.go(true);
}

/** The user chose to keep waiting. */
export function stayHere() {
    const leave = pending;
    pending = null;
    emit();
    leave?.stay?.();
}

/** True once the user confirmed leaving, so the guard must not touch the history any more. */
export const isLeaving = () => leaving;

/** `router.push` that asks first when a tool is working; the spare history entry is replaced, not kept. */
export function useGuardedPush() {
    const router = useRouter();
    return useCallback(
        (href: string) => requestLeave((guarded) => (guarded ? router.replace(href) : router.push(href))),
        [router],
    );
}
