'use client';

import { CaretDown } from '@phosphor-icons/react';
import { useId, useState, type ReactNode } from 'react';
import { cn } from '@/lib/utils';

/** The part that opens and closes. Its content stays in the page, so crawlers and in-page links still reach it. */
export function FoldBody({ id, open, children }: { id?: string; open: boolean; children: ReactNode }) {
    return (
        <div id={id} className="fold" data-open={open} inert={!open}>
            <div>{children}</div>
        </div>
    );
}

interface FoldProps {
    label: ReactNode;
    children: ReactNode;
    defaultOpen?: boolean;
    className?: string;
}

/** One line that opens to show more, with a dashed rule under it. */
export function Fold({ label, children, defaultOpen = false, className }: FoldProps) {
    const id = useId();
    const [open, setOpen] = useState(defaultOpen);

    return (
        <div className={cn('border-b border-dashed border-gray-300', className)}>
            <button
                type="button"
                aria-expanded={open}
                aria-controls={id}
                onClick={() => setOpen(!open)}
                className="flex min-h-14 w-full items-center gap-3 py-2 text-left text-lg font-medium text-ink active:scale-100!"
            >
                <span className="min-w-0 flex-1">{label}</span>
                <CaretDown
                    aria-hidden="true"
                    weight="bold"
                    className={cn('size-4 shrink-0 transition-transform duration-300', open && 'rotate-180')}
                />
            </button>
            <FoldBody id={id} open={open}>
                {children}
            </FoldBody>
        </div>
    );
}
