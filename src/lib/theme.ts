import { useSyncExternalStore } from 'react';
import { THEME_KEY as KEY } from './theme-script';

export type ThemeChoice = 'light' | 'dark' | 'system';

const CHANGE = 'theme-choice';
const SPREAD_MS = 700;

const root = () => document.documentElement;
const systemDark = () => matchMedia('(prefers-color-scheme: dark)');

/** Anything other than a stored light or dark means "follow the system". */
export const choiceFrom = (stored: string | null): ThemeChoice =>
    stored === 'light' || stored === 'dark' ? stored : 'system';

export const resolveDark = (choice: ThemeChoice, systemIsDark: boolean) =>
    choice === 'system' ? systemIsDark : choice === 'dark';

// Private mode blocks storage; the choice then lasts until the tab closes.
let unsaved: ThemeChoice = 'system';

function readChoice(): ThemeChoice {
    try {
        return choiceFrom(localStorage.getItem(KEY));
    } catch {
        return unsaved;
    }
}

function applyTheme(choice: ThemeChoice) {
    root().classList.toggle('dark', resolveDark(choice, systemDark().matches));
    window.dispatchEvent(new Event(CHANGE));
}

function storeChoice(choice: ThemeChoice) {
    unsaved = choice;
    try {
        if (choice === 'system') localStorage.removeItem(KEY);
        else localStorage.setItem(KEY, choice);
    } catch {
        // Kept in `unsaved`.
    }
}

/** Switches theme; the new theme spreads out as a circle from `origin` where the browser can. */
export function setTheme(choice: ThemeChoice, origin?: { x: number; y: number }) {
    storeChoice(choice);
    const unchanged = root().classList.contains('dark') === resolveDark(choice, systemDark().matches);
    const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (unchanged || !origin || calm || !document.startViewTransition) {
        applyTheme(choice);
        return;
    }

    const { x, y } = origin;
    const radius = Math.hypot(Math.max(x, innerWidth - x), Math.max(y, innerHeight - y));
    root().classList.add('theme-switching');
    const transition = document.startViewTransition(() => applyTheme(choice));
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
    // Only `finished` ends it: clearing earlier brings the default cross-fade back mid-spread.
    transition.finished.finally(() => root().classList.remove('theme-switching'));
}

/** While the choice is "system", follows the device. Returns the cleanup. */
export function followSystemTheme() {
    const media = systemDark();
    const update = () => {
        if (readChoice() === 'system') applyTheme('system');
    };
    media.addEventListener('change', update);
    return () => media.removeEventListener('change', update);
}

function subscribeChoice(onChange: () => void) {
    window.addEventListener(CHANGE, onChange);
    return () => window.removeEventListener(CHANGE, onChange);
}

export function useThemeChoice() {
    return useSyncExternalStore(subscribeChoice, readChoice, (): ThemeChoice => 'system');
}

function subscribeClass(onChange: () => void) {
    const observer = new MutationObserver(onChange);
    observer.observe(root(), { attributes: true, attributeFilter: ['class'] });
    return () => observer.disconnect();
}

export function useIsDark() {
    return useSyncExternalStore(
        subscribeClass,
        () => root().classList.contains('dark'),
        () => false,
    );
}
