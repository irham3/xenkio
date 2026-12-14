'use client';

import { usePathname } from 'next/navigation';
import { useEffect } from 'react';
import { toast } from 'sonner';
import { acceptsFile, clearHandoff, peekHandoff, takeHandoff } from '@/lib/file-handoff';

/** Long enough for a tool's code to arrive on a slow connection. */
const GIVE_UP_MS = 15_000;

/**
 * Puts a file chosen on the homepage into the tool's own file input, as if the
 * visitor had picked it there, so every upload tool takes it without its own code.
 */
export function FileHandoff() {
    const pathname = usePathname();

    useEffect(() => {
        if (!peekHandoff(pathname)) return;

        const fail = () => {
            clearHandoff();
            toast.error('This tool could not open that file. Choose one here instead.');
        };

        /** True once there is nothing left to wait for. */
        const deliver = () => {
            const file = peekHandoff(pathname);
            if (!file) return true;
            const inputs = [...document.querySelectorAll<HTMLInputElement>('main input[type="file"]')].filter(
                (input) => !input.disabled && !input.webkitdirectory,
            );
            if (inputs.length === 0) return false;
            const target = inputs.find((input) => acceptsFile(input.accept, file));
            if (!target) {
                fail();
                return true;
            }
            takeHandoff(pathname);
            const transfer = new DataTransfer();
            transfer.items.add(file);
            target.files = transfer.files;
            target.dispatchEvent(new Event('change', { bubbles: true }));
            return true;
        };

        let attempt = 0;
        let giveUp = 0;
        const observer = new MutationObserver(() => schedule());
        const stop = () => {
            observer.disconnect();
            window.clearTimeout(attempt);
            window.clearTimeout(giveUp);
        };
        // A tick later, so the tool that just appeared has finished setting up.
        const schedule = () => {
            window.clearTimeout(attempt);
            attempt = window.setTimeout(() => {
                if (deliver()) stop();
            });
        };

        observer.observe(document.body, { childList: true, subtree: true, attributeFilter: ['disabled'] });
        giveUp = window.setTimeout(() => {
            stop();
            if (peekHandoff(pathname)) fail();
        }, GIVE_UP_MS);
        schedule();

        return stop;
    }, [pathname]);

    return null;
}
