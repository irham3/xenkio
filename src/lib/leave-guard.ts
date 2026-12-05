'use client';

import { useRouter } from 'next/navigation';
import { useCallback, useEffect, useRef, useSyncExternalStore } from 'react';

/** What happens when the user leaves while a tool is still working. */
interface PendingLeave {
    /** `guarded` is true when the guard's spare history entry is still in place. */
    go: (guarded: boolean) => void;
    stay?: () => void;
}

/** One entry per tool that is working right now; `cancel` stops its work. */
interface BusyEntry {
    cancel?: () => void;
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
export function useLeaveGuard(working: boolean, onCancel?: () => void) {
    const cancelRef = useRef(onCancel);
    useEffect(() => {
        cancelRef.current = onCancel;
    });

    useEffect(() => {
        if (!working) return;
        const entry: BusyEntry = { cancel: () => cancelRef.current?.() };
        leaving = false;
        busy.add(entry);
        emit();
        return () => {
            busy.delete(entry);
            emit();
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
    pending = { go, stay };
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
