'use client';

import { useId, useRef, type ReactNode } from 'react';

interface PhoneDockProps {
    /** The player on one line. */
    player: ReactNode;
    /** The save form, shown in a sheet that slides over the settings. */
    children: ReactNode;
}

/** On a phone, listening and saving stay at the bottom edge while the settings scroll. */
export function PhoneDock({ player, children }: PhoneDockProps) {
    const sheet = useRef<HTMLDialogElement>(null);
    const title = useId();

    return (
        <>
            <div
                role="group"
                aria-label="Listen and save"
                className="sticky bottom-0 z-20 -mx-4 flex items-center gap-2 bg-surface px-3 pt-2.5 pb-[max(0.625rem,env(safe-area-inset-bottom))] shadow-[0_-10px_30px_-12px_rgb(10_26_42/0.35)] sm:-mx-7"
            >
                {player}
                <button type="button" className="btn-primary shrink-0 px-4" onClick={() => sheet.current?.showModal()}>
                    Save
                </button>
            </div>
            <dialog
                ref={sheet}
                aria-labelledby={title}
                className="mx-0 mt-auto mb-0 max-h-[85dvh] w-full max-w-none overscroll-contain bg-surface p-5 text-ink backdrop:bg-black/50"
                // A press on the backdrop lands on the dialog itself, not on its content
                onClick={(event) => event.target === event.currentTarget && event.currentTarget.close()}
            >
                <div>
                    <div className="mb-3 flex items-center justify-between gap-3">
                        <h2 id={title} className="text-xl font-semibold">
                            Save
                        </h2>
                        <button type="button" className="link-action min-h-11" onClick={() => sheet.current?.close()}>
                            Close
                        </button>
                    </div>
                    {children}
                </div>
            </dialog>
        </>
    );
}
