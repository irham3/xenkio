'use client';

import { LockSimpleOpen } from '@phosphor-icons/react/dist/ssr';
import { useSyncExternalStore } from 'react';
import { cn } from '@/lib/utils';

const subscribe = () => () => undefined;

/** Says what is missing when the page was opened over plain HTTP; renders nothing otherwise. */
export function HttpsNotice({ children, className }: { children: React.ReactNode; className?: string }) {
    const secure = useSyncExternalStore(
        subscribe,
        () => window.isSecureContext,
        () => true,
    );
    if (secure) return null;
    return (
        <p
            role="note"
            className={cn(
                'flex items-start gap-2 rounded-2xl border border-gray-300 bg-surface p-3 text-sm text-ink',
                className,
            )}
        >
            <LockSimpleOpen className="mt-0.5 size-4 shrink-0" weight="bold" aria-hidden="true" />
            <span>{children}</span>
        </p>
    );
}
