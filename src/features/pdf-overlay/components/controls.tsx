'use client';

import { useId, useState, type ReactNode } from 'react';
import { Slider } from '@/components/ui/slider';
import { Switch } from '@/components/ui/switch';
import { cn } from '@/lib/utils';
import type { Anchor } from '../lib/geometry';

const LABEL = 'text-sm font-medium text-gray-700';
/** 16px on phones so iOS does not zoom into the field. */
export const FIELD = 'field text-base sm:text-sm';

/** A group of settings, split from the next one by a dashed line. */
export function SettingGroup({ title, children }: { title?: string; children: ReactNode }) {
    return (
        <div className="space-y-4 border-b border-dashed border-gray-200 pb-5 last:border-b-0 last:pb-0">
            {title && <h3 className="text-sm font-semibold text-ink">{title}</h3>}
            {children}
        </div>
    );
}

/** Settings most files never need, closed until asked for. */
export function MoreSettings({ label, children }: { label: string; children: ReactNode }) {
    return (
        <details className="space-y-4 border-b border-dashed border-gray-200 pb-5 last:border-b-0 last:pb-0">
            <summary className="min-h-11 cursor-pointer content-center rounded-md text-sm font-semibold text-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring">
                {label}
            </summary>
            {children}
        </details>
    );
}

interface Option<T extends string> {
    value: T;
    label: string;
}

/** Two to five exclusive choices as a row of radio buttons. */
export function ChoiceGroup<T extends string>({
    legend,
    value,
    options,
    onChange,
}: {
    legend: string;
    value: T;
    options: Option<T>[];
    onChange: (value: T) => void;
}) {
    const name = useId();
    return (
        <fieldset className="space-y-2">
            <legend className={cn(LABEL, 'mb-2')}>{legend}</legend>
            <div
                className="grid gap-1 rounded-full bg-washi-deep p-1"
                style={{ gridTemplateColumns: `repeat(${options.length}, minmax(0, 1fr))` }}
            >
                {options.map((option) => (
                    <label
                        key={option.value}
                        className="relative flex min-h-11 cursor-pointer items-center justify-center rounded-full px-2 text-center text-sm font-medium text-gray-700 transition-colors has-checked:bg-solid has-checked:text-white has-focus-visible:ring-2 has-focus-visible:ring-ring has-focus-visible:ring-offset-2"
                    >
                        <input
                            type="radio"
                            name={name}
                            value={option.value}
                            checked={value === option.value}
                            onChange={() => onChange(option.value)}
                            className="sr-only"
                        />
                        {option.label}
                    </label>
                ))}
            </div>
        </fieldset>
    );
}

const SPOT_LABELS: Record<Anchor, string> = {
    'top-left': 'Top left',
    'top-center': 'Top centre',
    'top-right': 'Top right',
    'middle-left': 'Middle left',
    'middle-center': 'Centre',
    'middle-right': 'Middle right',
    'bottom-left': 'Bottom left',
    'bottom-center': 'Bottom centre',
    'bottom-right': 'Bottom right',
};

export const spotLabel = (spot: Anchor) => SPOT_LABELS[spot];

/** Spots on a small drawing of a page, as radio buttons. */
export function SpotPicker<T extends Anchor>({
    legend,
    value,
    spots,
    onChange,
    marked = [],
}: {
    legend: string;
    value: T;
    spots: T[];
    onChange: (value: T) => void;
    /** Spots that already hold something, shown with a dot. */
    marked?: T[];
}) {
    const name = useId();
    return (
        <fieldset>
            <legend className={cn(LABEL, 'mb-2')}>{legend}</legend>
            <div className="grid h-44 w-40 grid-cols-3 content-between justify-items-center rounded-lg border border-gray-300 bg-surface p-1">
                {spots.map((spot) => (
                    <label
                        key={spot}
                        title={SPOT_LABELS[spot]}
                        className="group relative flex size-11 cursor-pointer items-center justify-center rounded-md has-focus-visible:ring-2 has-focus-visible:ring-ring"
                    >
                        <input
                            type="radio"
                            name={name}
                            value={spot}
                            checked={value === spot}
                            onChange={() => onChange(spot)}
                            aria-label={SPOT_LABELS[spot]}
                            className="sr-only"
                        />
                        <span
                            aria-hidden="true"
                            className={cn(
                                'h-2 w-6 rounded-full bg-gray-200 transition-colors group-hover:bg-gray-300 group-has-checked:bg-solid',
                                marked.includes(spot) && 'bg-gray-400',
                            )}
                        />
                    </label>
                ))}
            </div>
        </fieldset>
    );
}

export function SliderField({
    label,
    value,
    display,
    min,
    max,
    step = 1,
    onChange,
}: {
    label: string;
    value: number;
    /** How the value reads next to the label, for example "60 pt". */
    display: string;
    min: number;
    max: number;
    step?: number;
    onChange: (value: number) => void;
}) {
    const id = useId();
    return (
        <div className="space-y-3">
            <div className="flex items-center justify-between gap-3">
                <span id={id} className={LABEL}>
                    {label}
                </span>
                <span className="font-mono text-sm tabular-nums text-ink">{display}</span>
            </div>
            <Slider
                aria-labelledby={id}
                min={min}
                max={max}
                step={step}
                value={[value]}
                onValueChange={([next]) => onChange(next)}
                className="min-h-6"
            />
        </div>
    );
}

export function ColorField({
    label,
    value,
    onChange,
}: {
    label: string;
    value: string;
    onChange: (value: string) => void;
}) {
    const id = useId();
    return (
        <div className="flex items-center justify-between gap-3">
            <label htmlFor={id} className={LABEL}>
                {label}
            </label>
            <span className="flex items-center gap-2">
                <span className="font-mono text-sm text-gray-600">{value.toUpperCase()}</span>
                <input
                    id={id}
                    type="color"
                    value={value}
                    onChange={(event) => onChange(event.target.value)}
                    className="h-11 w-14 cursor-pointer rounded-lg border border-gray-300 bg-surface p-1"
                />
            </span>
        </div>
    );
}

export function SwitchField({
    label,
    hint,
    checked,
    onChange,
}: {
    label: string;
    hint?: string;
    checked: boolean;
    onChange: (checked: boolean) => void;
}) {
    const id = useId();
    return (
        <div className="flex min-h-11 items-center justify-between gap-3">
            <div className="space-y-0.5">
                <label htmlFor={id} className={LABEL}>
                    {label}
                </label>
                {hint && <p className="text-xs text-gray-600">{hint}</p>}
            </div>
            <Switch
                id={id}
                checked={checked}
                onCheckedChange={onChange}
                className="relative after:absolute after:-inset-x-1 after:-inset-y-2.5 after:content-['']"
            />
        </div>
    );
}

export function TextField({
    label,
    value,
    onChange,
    hint,
    error,
    placeholder,
    inputMode,
    maxLength = 200,
}: {
    label: string;
    value: string;
    onChange: (value: string) => void;
    hint?: string;
    error?: string | null;
    placeholder?: string;
    inputMode?: React.HTMLAttributes<HTMLInputElement>['inputMode'];
    maxLength?: number;
}) {
    const id = useId();
    const help = `${id}-help`;
    return (
        <div className="space-y-2">
            <label htmlFor={id} className={cn(LABEL, 'block')}>
                {label}
            </label>
            <input
                id={id}
                type="text"
                value={value}
                placeholder={placeholder}
                inputMode={inputMode}
                maxLength={maxLength}
                autoComplete="off"
                spellCheck={false}
                aria-invalid={error ? true : undefined}
                aria-describedby={hint || error ? help : undefined}
                onChange={(event) => onChange(event.target.value)}
                className={cn(FIELD, error && 'border-error-600')}
            />
            {(error || hint) && (
                <p id={help} className={cn('text-xs', error ? 'text-error-600' : 'text-gray-600')} aria-live="polite">
                    {error ?? hint}
                </p>
            )}
        </div>
    );
}

export function NumberField({
    label,
    value,
    min,
    max,
    onChange,
}: {
    label: string;
    value: number;
    min: number;
    max: number;
    onChange: (value: number) => void;
}) {
    const id = useId();
    // What is typed stays as typed until it is a valid number, so the field can be cleared.
    const [draft, setDraft] = useState<string | null>(null);
    return (
        <div className="space-y-2">
            <label htmlFor={id} className={cn(LABEL, 'block')}>
                {label}
            </label>
            <input
                id={id}
                type="text"
                inputMode="numeric"
                pattern="[0-9]*"
                value={draft ?? String(value)}
                onChange={(event) => {
                    setDraft(event.target.value);
                    const next = Number(event.target.value);
                    if (event.target.value.trim() && Number.isInteger(next) && next >= min && next <= max) {
                        onChange(next);
                    }
                }}
                onBlur={() => setDraft(null)}
                autoComplete="off"
                className={cn(FIELD, 'font-mono tabular-nums')}
            />
        </div>
    );
}
