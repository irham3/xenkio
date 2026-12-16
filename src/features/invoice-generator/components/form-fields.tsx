'use client';

import { useState } from 'react';
import { clampNumber } from '../lib/invoice-utils';
import { Input } from '@/components/ui/input';
import { cn } from '@/lib/utils';

export function SectionCard({
    title,
    icon: Icon,
    children,
    className,
}: {
    title: string;
    icon: React.ElementType;
    children: React.ReactNode;
    className?: string;
}) {
    return (
        <div className={cn('panel overflow-hidden', className)}>
            <div className="flex items-center gap-2.5 border-b border-gray-200 p-4">
                <Icon weight="bold" className="size-5 text-brand" />
                <h2 className="font-semibold text-ink">{title}</h2>
            </div>
            <div className="p-4">{children}</div>
        </div>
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
                    className="size-11 rounded-xl border-2 border-gray-200 cursor-pointer appearance-none bg-transparent"
                    style={{ backgroundColor: value }}
                />
                <div
                    className="absolute inset-0 rounded-xl pointer-events-none border-2 border-transparent"
                    style={{ backgroundColor: value }}
                />
            </div>
            <div className="flex-1">
                <p className="text-sm font-medium text-gray-700">{label}</p>
                <p className="text-xs text-gray-500">{value}</p>
            </div>
        </div>
    );
}
