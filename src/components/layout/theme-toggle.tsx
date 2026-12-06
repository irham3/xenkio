'use client';

import { Moon, Sun } from '@phosphor-icons/react';
import { toggleTheme } from '@/lib/theme';

/** Both icons render; CSS shows the one for the current theme, so there is no hydration flash. */
export function ThemeToggle() {
    return (
        <button
            type="button"
            onClick={(event) => {
                const box = event.currentTarget.getBoundingClientRect();
                toggleTheme({ x: box.left + box.width / 2, y: box.top + box.height / 2 });
            }}
            aria-label="Switch between light and dark theme"
            title="Switch theme"
            className="flex size-11 items-center justify-center rounded-full text-ink hover:bg-washi-deep"
        >
            <Moon aria-hidden="true" weight="fill" className="size-5 dark:hidden" />
            <Sun aria-hidden="true" weight="fill" className="hidden size-5 dark:block" />
        </button>
    );
}
