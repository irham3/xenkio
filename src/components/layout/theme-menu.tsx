'use client';

import { Moon, Sun } from '@phosphor-icons/react';
import type { ComponentProps } from 'react';
import { ThemePicker } from '@/components/layout/theme-picker';

/** Both icons render; CSS shows the one for the current theme, so there is no hydration flash. */
export function ThemeMenu({ id, panelProps }: { id: string; panelProps: ComponentProps<'div'> }) {
    return (
        <>
            <button
                type="button"
                popoverTarget={id}
                aria-label="Theme"
                title="Theme"
                className="hidden size-11 items-center justify-center rounded-full text-ink hover:bg-washi-deep lg:flex"
            >
                <Moon aria-hidden="true" weight="fill" className="size-5 dark:hidden" />
                <Sun aria-hidden="true" weight="fill" className="hidden size-5 dark:block" />
            </button>
            <div
                {...panelProps}
                id={id}
                className="fixed inset-auto top-(--below) right-[max(2rem,calc(50%-36rem))] m-0 w-72 rounded-full border border-gray-200 bg-surface p-1 text-ink shadow-lift"
            >
                <ThemePicker />
            </div>
        </>
    );
}
