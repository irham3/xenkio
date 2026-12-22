'use client';

import type { DiffChange } from '../types';

interface UnifiedDiffViewProps {
    changes: DiffChange[];
}

export function DiffText({ changes }: UnifiedDiffViewProps) {
    return (
        <>
            {changes.map((change, index) =>
                change.added ? (
                    <ins key={index} className="bg-[#ffe08a] text-[#0a1a2a] no-underline">
                        {change.value}
                    </ins>
                ) : change.removed ? (
                    <del key={index} className="bg-error-50 text-error-600">
                        {change.value}
                    </del>
                ) : (
                    <span key={index}>{change.value}</span>
                ),
            )}
        </>
    );
}

export function UnifiedDiffView({ changes }: UnifiedDiffViewProps) {
    return (
        <div tabIndex={0} aria-label="Differences" className="ruled leading-6! wrap-break-word whitespace-pre-wrap">
            <DiffText changes={changes} />
        </div>
    );
}
