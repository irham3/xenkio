import { useSyncExternalStore } from 'react';
import { THEME_KEY as KEY } from './theme-script';

const root = () => document.documentElement;

const SPREAD_MS = 700;

function applyTheme(dark: boolean) {
    root().classList.toggle('dark', dark);
    try {
        localStorage.setItem(KEY, dark ? 'dark' : 'light');
    } catch {
        // Private mode: the choice still applies until the tab closes.
    }
}

/** Switches theme; the new theme spreads out as a circle from `origin` where the browser can. */
export function toggleTheme(origin?: { x: number; y: number }) {
    const dark = !root().classList.contains('dark');
    const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (!origin || calm || !document.startViewTransition) {
        applyTheme(dark);
        return;
    }

    const { x, y } = origin;
    const radius = Math.hypot(Math.max(x, innerWidth - x), Math.max(y, innerHeight - y));
    root().classList.add('theme-switching');
    const transition = document.startViewTransition(() => applyTheme(dark));
    transition.ready.then(() =>
        root().animate(
            { clipPath: [`circle(0px at ${x}px ${y}px)`, `circle(${radius}px at ${x}px ${y}px)`] },
            {
                duration: SPREAD_MS,
                easing: 'cubic-bezier(0.22, 1, 0.36, 1)',
                pseudoElement: '::view-transition-new(root)',
            },
        ),
    );
    const done = () => root().classList.remove('theme-switching');
    transition.finished.finally(done);
    // A hidden tab never finishes a view transition; do not leave the header unnamed.
    setTimeout(done, SPREAD_MS + 600);
}

function subscribe(onChange: () => void) {
    const observer = new MutationObserver(onChange);
    observer.observe(root(), { attributes: true, attributeFilter: ['class'] });
    return () => observer.disconnect();
}

export function useIsDark() {
    return useSyncExternalStore(
        subscribe,
        () => root().classList.contains('dark'),
        () => false,
    );
}
