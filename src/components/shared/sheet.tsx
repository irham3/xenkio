import type { ReactNode } from 'react';
import { cn } from '@/lib/utils';

/** A sheet of paper with a cut corner. `className` styles the inside. */
export function Sheet({ children, className }: { children: ReactNode; className?: string }) {
    return (
        <div className="paper">
            <div className={cn('paper-sheet p-5 sm:p-8 md:p-10', className)}>{children}</div>
        </div>
    );
}
