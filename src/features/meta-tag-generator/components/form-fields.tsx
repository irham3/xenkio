'use client';

import { ReactNode, useId, useState } from 'react';
import { CaretDown, CaretUp } from '@phosphor-icons/react/dist/ssr';
import { cn } from '@/lib/utils';

const CONTROL_CLASS = 'field';
const LABEL_CLASS = 'text-ink';

interface FieldProps {
    label: string;
    value: string;
    onChange: (value: string) => void;
    placeholder?: string;
    hint?: string;
    aside?: ReactNode;
}

function FieldShell({
    id,
    label,
    hint,
    aside,
    children,
}: Pick<FieldProps, 'label' | 'hint' | 'aside'> & { id: string; children: ReactNode }) {
    return (
        <div className="min-w-0 space-y-1">
            <div className="flex flex-wrap items-center justify-between gap-2">
                <label htmlFor={id} className={LABEL_CLASS}>
                    {label}
                </label>
                {aside}
            </div>
            {children}
            {hint && (
                <p id={`${id}-hint`} className="text-[0.9375rem] text-gray-600">
                    {hint}
                </p>
            )}
        </div>
    );
}

export function TextField({
    label,
    value,
    onChange,
    placeholder,
    hint,
    aside,
    type = 'text',
}: FieldProps & { type?: 'text' | 'url' }) {
    const id = useId();
    return (
        <FieldShell id={id} label={label} hint={hint} aside={aside}>
            <input
                id={id}
                type={type}
                inputMode={type === 'url' ? 'url' : undefined}
                value={value}
                onChange={(e) => onChange(e.target.value)}
                aria-describedby={hint ? `${id}-hint` : undefined}
                className={cn(CONTROL_CLASS, type === 'url' && 'font-mono')}
                placeholder={placeholder}
            />
        </FieldShell>
    );
}

export function TextAreaField({ label, value, onChange, placeholder, hint, aside }: FieldProps) {
    const id = useId();
    return (
        <FieldShell id={id} label={label} hint={hint} aside={aside}>
            <textarea
                id={id}
                value={value}
                onChange={(e) => onChange(e.target.value)}
                aria-describedby={hint ? `${id}-hint` : undefined}
                className={cn(CONTROL_CLASS, 'min-h-20 resize-y')}
                placeholder={placeholder}
            />
        </FieldShell>
    );
}

export function SelectField({
    label,
    value,
    onChange,
    options,
    hint,
}: Omit<FieldProps, 'placeholder' | 'aside'> & { options: ReadonlyArray<{ value: string; label: string }> }) {
    const id = useId();
    return (
        <FieldShell id={id} label={label} hint={hint}>
            <select
                id={id}
                value={value}
                onChange={(e) => onChange(e.target.value)}
                aria-describedby={hint ? `${id}-hint` : undefined}
                className={cn(CONTROL_CLASS, 'cursor-pointer')}
            >
                {options.map((option) => (
                    <option key={option.value} value={option.value}>
                        {option.label}
                    </option>
                ))}
            </select>
        </FieldShell>
    );
}

export function CollapsibleSection({
    title,
    defaultOpen = false,
    children,
}: {
    title: string;
    defaultOpen?: boolean;
    children: ReactNode;
}) {
    const [open, setOpen] = useState(defaultOpen);
    const panelId = useId();
    const Caret = open ? CaretUp : CaretDown;

    return (
        <div className="border-t border-dashed border-gray-300 pt-2">
            <h3 className="text-lg font-semibold text-ink">
                <button
                    type="button"
                    data-idle=""
                    onClick={() => setOpen(!open)}
                    aria-expanded={open}
                    aria-controls={panelId}
                    className="flex min-h-11 w-full cursor-pointer items-center justify-between gap-3 text-left"
                >
                    {title}
                    <Caret className="size-4 shrink-0 text-gray-600" weight="bold" />
                </button>
            </h3>
            <div id={panelId} hidden={!open} className="space-y-4 pt-2 pb-3">
                {children}
            </div>
        </div>
    );
}
