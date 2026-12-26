'use client';

import { GithubLogo } from '@phosphor-icons/react/dist/ssr';
import { useEffect } from 'react';
import { toast } from 'sonner';
import { buttonVariants } from '@/components/ui/button';
import { REPO_URL } from '@/data/site';
import { claimStarInvite, onResult } from '@/lib/star-invite';
import { cn } from '@/lib/utils';

/** Lets the tool's own "Downloaded" or "Copied" message be read first. */
const DELAY_MS = 2500;
const VISIBLE_MS = 15_000;

function invite() {
    // Offline the link leads nowhere and an open dialog hides it, so the one invitation waits for a later result.
    if (!navigator.onLine || document.querySelector('[role="dialog"], dialog[open]')) return;
    if (!claimStarInvite(() => window.localStorage)) return;
    const id = toast('Xenkio is open source', {
        description: 'A star helps other people find it.',
        className: 'font-sans',
        duration: VISIBLE_MS,
        closeButton: true,
        action: (
            <a
                href={REPO_URL}
                target="_blank"
                rel="noopener noreferrer"
                data-placement="star_invite"
                className={cn(buttonVariants({ size: 'sm' }), 'ml-auto shrink-0 gap-1.5')}
                onClick={() => toast.dismiss(id)}
            >
                <GithubLogo aria-hidden="true" weight="fill" className="size-4" />
                Star on GitHub
            </a>
        ),
    });
}

/** Asks for a GitHub star once per browser, after a tool has done its job and never before. */
export function StarInvite() {
    useEffect(() => {
        let timer: number | undefined;
        const stop = onResult(() => {
            window.clearTimeout(timer);
            timer = window.setTimeout(invite, DELAY_MS);
        });
        return () => {
            stop();
            window.clearTimeout(timer);
        };
    }, []);
    return null;
}
