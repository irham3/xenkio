'use client';

import { ReactNode, useId, useState } from 'react';
import { CaretDown, CaretUp } from '@phosphor-icons/react/dist/ssr';
import { cn } from '@/lib/utils';

const CONTROL_CLASS = 'field w-full text-sm';
const LABEL_CLASS = 'text-xs font-semibold text-gray-600';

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
        <div className="space-y-2 min-w-0">
            <div className="flex flex-wrap items-center justify-between gap-2">
                <label htmlFor={id} className={LABEL_CLASS}>
                    {label}
                </label>
                {aside}
            </div>
            {children}
            {hint && (
                <p id={`${id}-hint`} className="text-xs text-gray-600">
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
                className={cn(CONTROL_CLASS, 'h-10', type === 'url' && 'font-mono')}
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
                className={cn(CONTROL_CLASS, 'min-h-20 py-2 resize-y')}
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
                className={cn(CONTROL_CLASS, 'h-10 cursor-pointer')}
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

export function CollapsibleCard({
    title,
    icon,
    defaultOpen = false,
    children,
}: {
    title: string;
    icon: ReactNode;
    defaultOpen?: boolean;
    children: ReactNode;
}) {
    const [open, setOpen] = useState(defaultOpen);
    const panelId = useId();
    const Caret = open ? CaretUp : CaretDown;

    return (
        <div className="panel overflow-hidden">
            <h2 className="text-lg font-semibold text-ink">
                <button
                    type="button"
                    onClick={() => setOpen(!open)}
                    aria-expanded={open}
                    aria-controls={panelId}
                    className="w-full flex items-center justify-between gap-3 p-6 md:px-8 cursor-pointer text-left hover:bg-gray-50 transition-colors"
                >
                    <span className="flex items-center gap-2">
                        {icon}
                        {title}
                    </span>
                    <Caret className="h-4 w-4 shrink-0 text-gray-600" weight="duotone" />
                </button>
            </h2>
            <div id={panelId} hidden={!open} className="px-6 md:px-8 pb-6 md:pb-8 space-y-5">
                {children}
            </div>
        </div>
    );
}
