'use client';

import { createContext, useContext, type ReactNode } from 'react';
import { FullscreenButton } from '@/components/tools/fullscreen-surface';
import { StartOverButton } from '@/components/tools/start-over-button';
import { ToolModels } from '@/components/tools/tool-models';
import type { ToolSession } from '@/components/tools/use-tool-session';
import { cn } from '@/lib/utils';

export const ToolSessionContext = createContext<ToolSession | null>(null);

/** The sheet of paper a tool works on. It overlaps the sky of the page header. */
export function ToolSurface({ children, className }: { children: ReactNode; className?: string }) {
    const session = useContext(ToolSessionContext);
    if (!session) return <section className={className}>{children}</section>;

    const { surface, runs, fullscreen, hasWork, startOver } = session;
    const { isFullscreen, isPseudo, toggle } = fullscreen;
    // The current copy comes first, so labels and lookups by id find it and not the one kept for undo.
    const copies = runs.previous === null ? [runs.current] : [runs.current, runs.previous];

    return (
        <section
            ref={surface}
            tabIndex={-1}
            aria-label="Tool"
            data-fullscreen={isFullscreen || undefined}
            className={cn(
                'tool-body relative mx-auto w-full max-w-[74rem] px-2 outline-none sm:px-8',
                className,
                isFullscreen && 'max-w-none overflow-auto bg-surface p-0 sm:p-0',
                isPseudo && 'fixed inset-0 z-[100]',
            )}
        >
            {isFullscreen && (
                <div data-idle="" className="absolute top-3 right-4 z-10 flex gap-2 print:hidden">
                    {hasWork && <StartOverButton onClick={startOver} />}
                    <FullscreenButton active onClick={toggle} className="size-11" />
                </div>
            )}
            <div className={cn('relative', isFullscreen && 'pt-14')}>
                {/* The paper is its own layer: a clip or filter around the tool would cut off its menus and dialogs. */}
                {!isFullscreen && (
                    <span aria-hidden="true" className="paper absolute inset-0 print:hidden">
                        <span className="paper-sheet block h-full" />
                    </span>
                )}
                <div className="tool-sheet relative p-4 sm:p-7 print:p-0">
                    <ToolModels />
                    {copies.map((run) => (
                        <div key={run} hidden={run !== runs.current} className={run > 0 ? 'tool-fresh' : undefined}>
                            {children}
                        </div>
                    ))}
                </div>
            </div>
        </section>
    );
}
