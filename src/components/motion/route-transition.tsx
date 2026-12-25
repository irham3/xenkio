/// <reference types="react/canary" />
'use client';

import { usePathname } from 'next/navigation';
import { ViewTransition, useEffect, useLayoutEffect, useState } from 'react';

const NAME = 'tool-icon';

/** Takes the shared name off the clicked link's icon. */
function releaseSource() {
    document.querySelectorAll<SVGElement>('[data-vt-source]').forEach((icon) => {
        icon.style.viewTransitionName = 'none';
        icon.removeAttribute('data-vt-source');
    });
}

/**
 * Animates route changes with the View Transitions API. The icon of the clicked link and the
 * icon in the destination header share one name, so it travels between the two pages.
 */
export function RouteTransition({ children }: { children: React.ReactNode }) {
    const pathname = usePathname();
    const [settledPath, setSettledPath] = useState(pathname);

    // Animate only the render that changes the route. Tools update inside transitions
    // while you type (useDeferredValue), and those must not move the page.
    useEffect(() => {
        const frame = requestAnimationFrame(() => setSettledPath(pathname));
        return () => cancelAnimationFrame(frame);
    }, [pathname]);

    // The Tools menu and the search panel outlive the page change. Their icon has to give up the name
    // before the browser captures the new page, where the header uses it, or the animation is aborted.
    useLayoutEffect(releaseSource, [pathname]);

    useEffect(() => {
        const tag = (event: MouseEvent) => {
            if (!(event.target instanceof Element)) return;
            const icon = event.target.closest('a[href^="/tools/"]')?.querySelector<SVGElement>('svg[data-tool-icon]');
            if (!icon) return;
            // A name may appear only once per page.
            releaseSource();
            document.querySelectorAll<HTMLElement>('[data-vt-header]').forEach((header) => {
                header.style.viewTransitionName = 'none';
            });
            icon.style.viewTransitionName = NAME;
            icon.setAttribute('data-vt-source', '');
        };
        document.addEventListener('click', tag, true);
        return () => document.removeEventListener('click', tag, true);
    }, []);

    return (
        <ViewTransition default="none" update={pathname === settledPath ? 'none' : 'page'}>
            {children}
        </ViewTransition>
    );
}
