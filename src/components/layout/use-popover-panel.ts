'use client';

import { useCallback, useState, type RefObject, type ToggleEvent } from 'react';

/**
 * State and props for a native popover that hangs below the bar. The browser handles light dismiss,
 * Escape and focus return.
 */
export function usePopoverPanel(bar: RefObject<HTMLElement | null>) {
    const [open, setOpen] = useState(false);

    const onBeforeToggle = useCallback(
        (event: ToggleEvent<HTMLDivElement>) => {
            if (event.newState !== 'open' || !bar.current) return;
            const top = Math.round(bar.current.getBoundingClientRect().bottom + 8);
            event.currentTarget.style.setProperty('--below', `${top}px`);
        },
        [bar],
    );
    const onToggle = useCallback((event: ToggleEvent<HTMLDivElement>) => setOpen(event.newState === 'open'), []);

    return { open, panelProps: { popover: 'auto', onBeforeToggle, onToggle } as const };
}
