'use client';

import { useState } from 'react';
import { clampNumber } from '../lib/invoice-utils';
import { Input } from '@/components/ui/input';

export function Section({ title, children }: { title: string; children: React.ReactNode }) {
    return (
        <section className="space-y-3 border-t border-dashed border-gray-300 pt-4 first:border-0 first:pt-0">
            <h2 className="text-lg font-semibold text-ink">{title}</h2>
            {children}
        </section>
    );
}

// Keeps what the user typed ("", "0.", "-") while focused; the invoice only ever sees a valid number.
export function NumberInput({
    value,
    max,
    onValueChange,
    ...props
}: Omit<React.ComponentProps<typeof Input>, 'value' | 'onChange' | 'max'> & {
    value: number;
    max: number;
    onValueChange: (value: number) => void;
}) {
    const [draft, setDraft] = useState<string | null>(null);

    return (
        <Input
            {...props}
            type="number"
            inputMode="decimal"
            min="0"
            max={max}
            value={draft ?? String(value)}
            onChange={(e) => {
                setDraft(e.target.value);
                onValueChange(clampNumber(Number(e.target.value), max));
            }}
            onBlur={() => setDraft(null)}
        />
    );
}

export function ColorPicker({
    value,
    onChange,
    label,
}: {
    value: string;
    onChange: (color: string) => void;
    label: string;
}) {
    return (
        <div className="flex items-center gap-3">
            <div className="relative">
                <input
                    type="color"
                    aria-label={`${label} color`}
                    value={value}
                    onChange={(e) => onChange(e.target.value)}
                    className="size-11 cursor-pointer appearance-none border border-gray-300 bg-transparent"
                    style={{ backgroundColor: value }}
                />
                <div
                    className="pointer-events-none absolute inset-0 border-2 border-transparent"
                    style={{ backgroundColor: value }}
                />
            </div>
            <div className="flex-1">
                <p className="text-ink">{label}</p>
                <p className="font-mono text-[0.9375rem] text-gray-600">{value}</p>
            </div>
        </div>
    );
}
