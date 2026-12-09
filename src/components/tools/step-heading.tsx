import type { ReactNode } from 'react';
import { cn } from '@/lib/utils';

interface StepHeadingProps {
    step: number;
    children: ReactNode;
    className?: string;
}

export function StepHeading({ step, children, className }: StepHeadingProps) {
    return (
        <h2 className={cn('flex items-center gap-2.5 text-lg font-semibold text-ink', className)}>
            <span
                aria-hidden="true"
                className="grid size-7 shrink-0 place-items-center rounded-full bg-solid text-sm font-semibold text-white"
            >
                {step}
            </span>
            {children}
        </h2>
    );
}
