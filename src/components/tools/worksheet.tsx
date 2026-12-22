'use client';

import type { ComponentProps, ReactNode } from 'react';
import { cn } from '@/lib/utils';

/*
 * Squared paper for calculators: the sum is written out as a sentence with the numbers highlighted, and the answer is
 * on a receipt beside it.
 */

export function Worksheet({ children, aside }: { children: ReactNode; aside: ReactNode }) {
    return (
        <div className="worksheet">
            <div className="min-w-0">{children}</div>
            <div className="min-w-0">{aside}</div>
        </div>
    );
}

/** A line of the sum. Put `Blank` and `BlankSelect` where the numbers go. */
export function Sentence({ children }: { children: ReactNode }) {
    return <div className="sum">{children}</div>;
}

type BlankProps = Omit<ComponentProps<'input'>, 'value' | 'onChange'> & {
    'aria-label': string;
    value: string;
    onChange: (value: string) => void;
};

/** A highlighted number to fill in. It grows with what is typed. */
export function Blank({ value, onChange, className, ...props }: BlankProps) {
    return (
        <input
            inputMode="decimal"
            autoComplete="off"
            {...props}
            value={value}
            onChange={(event) => onChange(event.target.value)}
            style={{
                width: `${Math.min(Math.max(value.length, props.placeholder?.length ?? 2, 2), 18) * 0.66 + 0.9}em`,
            }}
            className={cn('blank', className)}
        />
    );
}

export function BlankSelect({ className, ...props }: ComponentProps<'select'> & { 'aria-label': string }) {
    return <select {...props} className={cn('blank cursor-pointer', className)} />;
}

interface ReceiptProps {
    label: string;
    /** The answer. */
    value: ReactNode;
    rows?: { label: string; value: ReactNode }[];
    children?: ReactNode;
}

export function Receipt({ label, value, rows = [], children }: ReceiptProps) {
    return (
        <div className="receipt theme-fixed" aria-live="polite">
            <div className="receipt-paper">
                <p>{label}</p>
                <p className="mt-1 text-[2.25rem] leading-tight font-semibold tracking-tight break-words tabular-nums">
                    {value}
                </p>
                {rows.length > 0 && (
                    <dl className="mt-4 grid grid-cols-[1fr_auto] gap-x-3 gap-y-2 border-t-2 border-dashed border-[#b9b29c] pt-4">
                        {rows.map((row) => (
                            <div key={row.label} className="contents">
                                <dt>{row.label}</dt>
                                <dd className="text-right font-semibold tabular-nums">{row.value}</dd>
                            </div>
                        ))}
                    </dl>
                )}
                {children && <div className="mt-4">{children}</div>}
            </div>
        </div>
    );
}
