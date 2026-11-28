import { cn } from '@/lib/utils';

/** One quiet line for a result area that has nothing to show yet. */
export function EmptyState({ children, className }: { children: React.ReactNode; className?: string }) {
    return (
        <div className={cn('flex min-h-32 flex-1 items-center justify-center px-4 py-8 text-center', className)}>
            <p className="max-w-xs text-pretty text-sm text-gray-600">{children}</p>
        </div>
    );
}
