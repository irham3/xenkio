'use client';

import { useId } from 'react';
import { setTheme, useThemeChoice, type ThemeChoice } from '@/lib/theme';

const CHOICES: { value: ThemeChoice; label: string }[] = [
    { value: 'light', label: 'Light' },
    { value: 'dark', label: 'Dark' },
    { value: 'system', label: 'System' },
];

export function ThemePicker() {
    const choice = useThemeChoice();
    const name = useId();
    return (
        <fieldset className="flex gap-1 rounded-full bg-washi-deep p-1">
            <legend className="sr-only">Theme</legend>
            {CHOICES.map(({ value, label }) => (
                <label
                    key={value}
                    className="flex-1 cursor-pointer rounded-full px-4 py-2 text-center text-sm font-semibold text-ink has-checked:bg-surface has-checked:shadow-sm has-focus-visible:outline-2 has-focus-visible:outline-brand"
                >
                    <input
                        type="radio"
                        name={name}
                        value={value}
                        checked={choice === value}
                        onChange={(event) => {
                            const box = event.currentTarget.parentElement?.getBoundingClientRect();
                            setTheme(value, box && { x: box.left + box.width / 2, y: box.top + box.height / 2 });
                        }}
                        className="sr-only"
                    />
                    {label}
                </label>
            ))}
        </fieldset>
    );
}
