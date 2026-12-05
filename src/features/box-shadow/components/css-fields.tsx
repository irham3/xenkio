'use client';

import { useState } from 'react';
import { Input, type InputProps } from '@/components/ui/input';
import { cn } from '@/lib/utils';

/** `#rrggbb` for a 3 or 6 digit hex typed with or without `#`, otherwise null. */
export function normalizeHex(raw: string): string | null {
    const digits = /^#?([0-9a-f]{3}|[0-9a-f]{6})$/i.exec(raw.trim())?.[1].toLowerCase();
    if (!digits) return null;
    return `#${digits.length === 3 ? digits.replace(/./g, '$&$&') : digits}`;
}

export function hexToRgba(hex: string, opacity: number): string {
    const r = parseInt(hex.slice(1, 3), 16);
    const g = parseInt(hex.slice(3, 5), 16);
    const b = parseInt(hex.slice(5, 7), 16);
    return `rgba(${r}, ${g}, ${b}, ${(opacity / 100).toFixed(2)})`;
}

interface ColorFieldProps {
    label: string;
    value: string;
    onChange: (hex: string) => void;
    size?: 'sm' | 'md';
    inputClassName?: string;
}

/** Swatch picker plus hex input. Only ever reports a complete `#rrggbb`, so CSS built from it stays valid. */
export function ColorField({ label, value, onChange, size = 'md', inputClassName }: ColorFieldProps) {
    const [draft, setDraft] = useState<string | null>(null);
    const swatchSize = size === 'sm' ? 'w-8 h-8' : 'w-9 h-9';

    return (
        <div className="flex items-center gap-2 min-w-0">
            <div className="relative shrink-0 rounded-md focus-within:ring-2 focus-within:ring-primary focus-within:ring-offset-1">
                <div
                    className={cn('rounded-md border border-gray-200', swatchSize)}
                    style={{ backgroundColor: value }}
                />
                <input
                    type="color"
                    value={value}
                    onChange={(e) => onChange(e.target.value)}
                    className="absolute inset-0 w-full h-full opacity-0 cursor-pointer"
                    aria-label={label}
                />
            </div>
            <Input
                value={draft ?? value.toUpperCase()}
                onChange={(e) => {
                    const raw = e.target.value;
                    setDraft(raw);
                    // Short form waits for blur so typing "#abc123" does not flash "#aabbcc".
                    const hex = normalizeHex(raw);
                    if (hex && raw.replace('#', '').length === 6) onChange(hex);
                }}
                onBlur={() => {
                    const hex = draft === null ? null : normalizeHex(draft);
                    if (hex) onChange(hex);
                    setDraft(null);
                }}
                onKeyDown={(e) => {
                    if (e.key === 'Enter') e.currentTarget.blur();
                }}
                className={cn(
                    'min-w-0 font-mono text-xs uppercase bg-gray-50',
                    size === 'sm' ? 'h-8' : 'h-9',
                    inputClassName,
                )}
                maxLength={7}
                spellCheck={false}
                aria-label={`${label} hex value`}
            />
        </div>
    );
}

interface NumberFieldProps extends Omit<InputProps, 'type' | 'value' | 'onChange' | 'min' | 'max'> {
    value: number;
    min: number;
    max: number;
    onChange: (value: number) => void;
}

/** Number input that can be cleared and retyped; reports clamped numbers only. */
export function NumberField({ value, min, max, onChange, ...props }: NumberFieldProps) {
    const [draft, setDraft] = useState<string | null>(null);

    return (
        <Input
            {...props}
            type="number"
            min={min}
            max={max}
            value={draft ?? value}
            onChange={(e) => {
                const raw = e.target.value;
                setDraft(raw);
                if (raw !== '') onChange(Math.min(max, Math.max(min, Number(raw))));
            }}
            onBlur={() => setDraft(null)}
        />
    );
}
