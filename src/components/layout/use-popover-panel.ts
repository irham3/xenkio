'use client';

import {
    useCallback,
    useEffect,
    useRef,
    useState,
    type MouseEvent,
    type PointerEvent,
    type RefObject,
    type ToggleEvent,
} from 'react';

/** Long enough to ignore a pointer passing over the button, and to cross the gap down to the panel. */
const OPEN_DELAY = 80;
const CLOSE_DELAY = 250;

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

/**
 * Lets a mouse open a `popovertarget` button's panel by hovering. Touch and keyboard still use the
 * button, and a click on a hover-opened panel keeps it open instead of toggling it shut.
 */
export function useHoverOpen() {
    const timer = useRef<number>(undefined);
    const openedByHover = useRef(false);

    const later = useCallback((delay: number, run: () => void) => {
        window.clearTimeout(timer.current);
        timer.current = window.setTimeout(run, delay);
    }, []);
    useEffect(() => () => window.clearTimeout(timer.current), []);

    const leave = (event: PointerEvent<HTMLElement>, panel: Element | null) => {
        if (event.pointerType !== 'mouse' || !(panel instanceof HTMLElement)) return;
        later(CLOSE_DELAY, () => {
            if (openedByHover.current && !panel.querySelector(':focus-visible')) panel.togglePopover(false);
        });
    };

    return {
        triggerProps: {
            onPointerEnter: (event: PointerEvent<HTMLButtonElement>) => {
                const panel = event.currentTarget.popoverTargetElement;
                if (event.pointerType !== 'mouse' || !(panel instanceof HTMLElement)) return;
                later(OPEN_DELAY, () => {
                    if (panel.matches(':popover-open')) return;
                    openedByHover.current = true;
                    panel.togglePopover(true);
                });
            },
            onPointerLeave: (event: PointerEvent<HTMLButtonElement>) =>
                leave(event, event.currentTarget.popoverTargetElement),
            onClick: (event: MouseEvent<HTMLButtonElement>) => {
                window.clearTimeout(timer.current);
                const open = event.currentTarget.popoverTargetElement?.matches(':popover-open');
                if (open && openedByHover.current) event.preventDefault();
                openedByHover.current = false;
            },
        },
        panelProps: {
            onPointerEnter: () => window.clearTimeout(timer.current),
            onPointerLeave: (event: PointerEvent<HTMLDivElement>) => leave(event, event.currentTarget),
        },
    };
}
