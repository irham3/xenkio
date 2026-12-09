'use client';

import { useEffect } from 'react';
import { Dialog, DialogContent, DialogDescription, DialogTitle } from '@/components/ui/dialog';
import {
    confirmLeave,
    isLeaving,
    requestLeave,
    stayHere,
    useGuardedPush,
    useIsBusy,
    usePendingLeave,
} from '@/lib/leave-guard';

const SENTINEL = { xkLeaveGuard: true };

/**
 * While a tool is working, asks before the page is closed, reloaded or navigated away from.
 * Closing the tab uses the browser's own prompt; links and the back button use the dialog.
 */
export function LeaveGuard() {
    const push = useGuardedPush();
    const busy = useIsBusy();
    const pending = usePendingLeave();

    useEffect(() => {
        if (!busy) return;

        const onBeforeUnload = (event: BeforeUnloadEvent) => event.preventDefault();

        const onClick = (event: MouseEvent) => {
            if (
                event.defaultPrevented ||
                event.button !== 0 ||
                event.metaKey ||
                event.ctrlKey ||
                event.shiftKey ||
                event.altKey
            )
                return;
            const link = (event.target as Element | null)?.closest<HTMLAnchorElement>('a[href]');
            if (!link || link.target === '_blank' || link.hasAttribute('download')) return;
            const url = new URL(link.href, location.href);
            if (
                url.origin !== location.origin ||
                (url.pathname === location.pathname && url.search === location.search)
            )
                return;
            event.preventDefault();
            event.stopPropagation();
            push(url.pathname + url.search + url.hash);
        };

        // One extra history entry lets the back button be caught: it is consumed instead of leaving.
        history.pushState(SENTINEL, '', location.href);
        const onPopState = () => {
            if (isLeaving()) return;
            requestLeave(
                () => history.back(),
                () => history.pushState(SENTINEL, '', location.href),
            );
        };

        window.addEventListener('beforeunload', onBeforeUnload);
        window.addEventListener('popstate', onPopState);
        document.addEventListener('click', onClick, true);
        return () => {
            window.removeEventListener('beforeunload', onBeforeUnload);
            window.removeEventListener('popstate', onPopState);
            document.removeEventListener('click', onClick, true);
            // Work finished on its own: drop the spare entry so the back button behaves normally.
            if (!isLeaving() && history.state?.xkLeaveGuard) history.back();
        };
    }, [busy, push]);

    return (
        <Dialog
            open={pending !== null}
            onOpenChange={(open) => {
                if (!open) stayHere();
            }}
        >
            <DialogContent className="max-w-md rounded-2xl bg-surface">
                <DialogTitle className="text-lg font-semibold text-ink">
                    {pending?.copy?.title ?? 'Still working on it'}
                </DialogTitle>
                <DialogDescription className="text-sm text-gray-600">
                    {pending?.copy?.description ??
                        'This tool has not finished yet. If you leave now, the work stops and the progress is lost.'}
                </DialogDescription>
                <div className="flex flex-col-reverse gap-3 sm:flex-row sm:justify-end">
                    <button type="button" onClick={confirmLeave} className="btn-secondary cursor-pointer text-sm">
                        {pending?.copy?.leave ?? 'Cancel and leave'}
                    </button>
                    <button type="button" onClick={stayHere} autoFocus className="btn-primary cursor-pointer text-sm">
                        {pending?.copy?.stay ?? 'Keep waiting'}
                    </button>
                </div>
            </DialogContent>
        </Dialog>
    );
}
