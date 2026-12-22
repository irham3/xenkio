import type { ReactNode } from 'react';

/** The heading of a landing section, with one action beside it. */
export function SectionHead({ id, title, children }: { id: string; title: string; children?: ReactNode }) {
    return (
        <div className="flex flex-wrap items-center justify-between gap-x-6 gap-y-2">
            <h2 id={id} className="text-3xl font-semibold tracking-tight text-balance text-ink sm:text-[2.25rem]">
                {title}
            </h2>
            {children}
        </div>
    );
}
