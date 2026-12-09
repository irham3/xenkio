'use client';

import type { Icon as PhosphorIcon } from '@phosphor-icons/react';
// ─── KPI Card ──────────────────────────────────────────────
export function KpiCard({
    label,
    value,
    sub,
    icon: Icon,
    index = 0,
}: {
    label: string;
    value: string;
    sub?: string;
    icon: PhosphorIcon;
    index?: number;
}): React.ReactElement {
    return (
        <div
            className="bg-surface border border-gray-100 rounded-xl p-4 flex items-start gap-3 shadow-soft hover:shadow-soft transition-shadow animate-in fade-in slide-in-from-bottom-4 duration-500 fill-mode-both"
            style={{ animationDelay: `${index * 75}ms` }}
        >
            <Icon weight="bold" className="mt-0.5 h-5 w-5 shrink-0 text-gray-500" />
            <div className="min-w-0">
                <p className="text-xs font-medium text-gray-400 ">{label}</p>
                <p className="text-xl font-semibold text-ink mt-0.5 truncate">{value}</p>
                {sub && <p className="text-xs text-gray-400 mt-0.5 truncate">{sub}</p>}
            </div>
        </div>
    );
}
