'use client';

import type { DiffChange } from '../types';
import { DiffText } from './unified-diff-view';

interface SplitDiffViewProps {
    changes: DiffChange[];
}

export function SplitDiffView({ changes }: SplitDiffViewProps) {
    const sides = [
        {
            title: 'Original',
            // Unchanged text can differ between the sides when an option ignores something.
            changes: changes
                .filter((change) => !change.added)
                .map((change) => ({ ...change, value: change.original ?? change.value })),
        },
        { title: 'Modified', changes: changes.filter((change) => !change.removed) },
    ];

    return (
        <div className="grid gap-x-10 gap-y-4 sm:grid-cols-2">
            {sides.map((side) => (
                <section key={side.title} className="min-w-0">
                    <h3 className="mb-2 font-semibold text-ink">{side.title}</h3>
                    <div tabIndex={0} aria-label={side.title} className="ruled wrap-break-word whitespace-pre-wrap">
                        <DiffText changes={side.changes} />
                    </div>
                </section>
            ))}
        </div>
    );
}
