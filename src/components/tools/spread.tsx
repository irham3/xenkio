'use client';

import type { ReactNode } from 'react';
import { cn } from '@/lib/utils';

/*
 * An open book for tools that turn one text into another, or settings into code: what goes in on the left page, what
 * comes out on the right one. It fills the tool's sheet to the edges, so nothing in it needs a box of its own.
 */

interface SpreadProps {
    /** Choices that decide what the whole tool does, such as Encode or Decode. They run across the top. */
    toolbar?: ReactNode;
    /** Usually two `Leaf`s. */
    children: ReactNode;
}

export function Spread({ toolbar, children }: SpreadProps) {
    return (
        <div className="spread">
            {toolbar && <div className="spread-bar">{toolbar}</div>}
            <div className="spread-pages">{children}</div>
        </div>
    );
}

interface LeafProps {
    title: string;
    /** Makes the title the label of this field. */
    htmlFor?: string;
    /** Beside the title: a sample link, Copy, Download. */
    actions?: ReactNode;
    /** Under the page: counts, or what a choice means. */
    foot?: ReactNode;
    children: ReactNode;
    className?: string;
}

export function Leaf({ title, htmlFor, actions, foot, children, className }: LeafProps) {
    return (
        <section className={cn('leaf', className)}>
            <div className="flex min-h-11 flex-wrap items-center justify-between gap-x-4 gap-y-1">
                <h2 className="text-xl font-semibold text-ink">
                    {htmlFor ? <label htmlFor={htmlFor}>{title}</label> : title}
                </h2>
                {actions && <div className="flex flex-wrap items-center gap-x-4 gap-y-1">{actions}</div>}
            </div>
            {children}
            {foot && <div className="text-[0.9375rem] text-gray-600">{foot}</div>}
        </section>
    );
}

interface ExampleProps {
    /** A short real input, and exactly what this tool makes of it. */
    from: ReactNode;
    to: ReactNode;
    /** Puts the example into the tool. */
    onTry?: () => void;
}

/** The right page before there is anything to show: one worked example instead of an empty box. */
export function Example({ from, to, onTry }: ExampleProps) {
    return (
        <div className="flex flex-1 flex-col items-start justify-center gap-3 py-6">
            <p className="text-gray-600">For example</p>
            <span className="example-slip -rotate-1 bg-[#ffe08a]">{from}</span>
            <span className="text-gray-600">becomes</span>
            <span className="example-slip rotate-1 bg-white">{to}</span>
            {onTry && (
                <button type="button" onClick={onTry} className="link-action">
                    Try this example
                </button>
            )}
        </div>
    );
}

/** What went wrong and how to fix it, on a slip of red paper. */
export function ErrorSlip({ children }: { children: ReactNode }) {
    return (
        <div role="alert" className="-rotate-[0.6deg] bg-error-50 px-4 py-3 font-medium text-pretty text-error-600">
            {children}
        </div>
    );
}

/** Something still to do or worth knowing. Nothing went wrong. */
export function NoteSlip({ children }: { children: ReactNode }) {
    return (
        <div role="status" className="theme-fixed bg-marker px-4 py-3 text-pretty text-ink">
            {children}
        </div>
    );
}

interface ChoicesProps<T extends string> {
    /** Read out before the choices. Shown only with `showLegend`. */
    legend: string;
    showLegend?: boolean;
    name: string;
    value: T;
    options: readonly { value: T; label: ReactNode; disabled?: boolean }[];
    onChange: (value: T) => void;
    className?: string;
}

/** A handful of options where one applies. */
export function Choices<T extends string>({
    legend,
    showLegend = false,
    name,
    value,
    options,
    onChange,
    className,
}: ChoicesProps<T>) {
    return (
        <fieldset className={cn('min-w-0', className)}>
            <legend className={showLegend ? 'font-medium text-ink' : 'sr-only'}>{legend}</legend>
            <div className="flex flex-wrap gap-x-5">
                {options.map((option) => (
                    <label
                        key={option.value}
                        className="flex min-h-11 cursor-pointer items-center gap-2 text-ink has-disabled:cursor-not-allowed has-disabled:text-gray-500"
                    >
                        <input
                            type="radio"
                            name={name}
                            value={option.value}
                            checked={option.value === value}
                            disabled={option.disabled}
                            onChange={() => onChange(option.value)}
                            className="size-[1.125rem] shrink-0 accent-primary"
                        />
                        <span className={option.value === value ? 'font-semibold' : undefined}>{option.label}</span>
                    </label>
                ))}
            </div>
        </fieldset>
    );
}
