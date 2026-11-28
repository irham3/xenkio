'use client';

import { cn } from '@/lib/utils';
import { CollisionResult, RiskLevel } from '../types';
import {
    CheckCircle,
    Info,
    ShieldWarning,
    Warning,
    WarningOctagon,
} from '@phosphor-icons/react/dist/ssr';
import type { Icon as PhosphorIcon } from '@phosphor-icons/react';

interface CollisionResultCardProps {
    result: CollisionResult;
}

const RISK_CONFIG: Record<RiskLevel, {
    label: string;
    color: string;
    bg: string;
    border: string;
    barColor: string;
    Icon: PhosphorIcon;
}> = {
    negligible: {
        label: 'Negligible',
        color: 'text-success-700',
        bg: 'bg-success-50',
        border: 'border-success-100',
        barColor: 'bg-success-500',
        Icon: CheckCircle,
    },
    low: {
        label: 'Low',
        color: 'text-primary-700',
        bg: 'bg-primary-50',
        border: 'border-primary-200',
        barColor: 'bg-primary-500',
        Icon: Info,
    },
    moderate: {
        label: 'Moderate',
        color: 'text-amber-700',
        bg: 'bg-amber-50',
        border: 'border-amber-200',
        barColor: 'bg-amber-400',
        Icon: Warning,
    },
    high: {
        label: 'High',
        color: 'text-amber-800',
        bg: 'bg-amber-100',
        border: 'border-amber-300',
        barColor: 'bg-amber-600',
        Icon: ShieldWarning,
    },
    critical: {
        label: 'Critical',
        color: 'text-error-600',
        bg: 'bg-error-50',
        border: 'border-error-500/40',
        barColor: 'bg-error-500',
        Icon: WarningOctagon,
    },
};

function riskBarWidth(p: number): number {
    // Logarithmic scale: 0 → 0%, 1e-15 → 5%, 1 → 100%
    if (p <= 0) return 0;
    if (p >= 1) return 100;
    // map log10(p) from [-15, 0] → [5, 100]
    const log = Math.log10(p);
    const clamped = Math.max(-15, Math.min(0, log));
    return 5 + ((clamped + 15) / 15) * 95;
}

export function CollisionResultCard({ result }: CollisionResultCardProps) {
    const risk = RISK_CONFIG[result.riskLevel];
    const { Icon } = risk;
    const barWidth = riskBarWidth(result.probability);

    return (
        <div className="space-y-6">
            {/* Main probability display */}
            <div className={cn('rounded-2xl border-2 p-6', risk.border, risk.bg)}>
                <div className="flex flex-wrap items-start justify-between gap-3 mb-4" aria-live="polite">
                    <div>
                        <p className="text-xs font-semibold text-gray-600 mb-1">
                            Collision probability
                        </p>
                        <p className={cn('break-all text-3xl font-semibold tracking-tight', risk.color)}>
                            {result.probabilityPct}
                        </p>
                    </div>
                    <div className={cn('flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-semibold', risk.bg, risk.color, 'border', risk.border)}>
                        <Icon size={13} weight="duotone" />
                        {risk.label} risk
                    </div>
                </div>

                {/* Risk bar */}
                <div className="mt-2 space-y-1.5">
                    <div className="h-2.5 w-full bg-white/60 rounded-full overflow-hidden border border-white/80">
                        <div
                            className={cn('h-full rounded-full transition-[width] duration-700', risk.barColor)}
                            style={{ width: `${barWidth}%` }}
                        />
                    </div>
                    <div className="flex justify-between text-xs font-semibold text-gray-600">
                        <span>Negligible</span>
                        <span>Critical</span>
                    </div>
                </div>
            </div>

            {/* Stats grid */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <StatCard
                    label="1-in-a-million risk"
                    value={result.safeCount1in1million}
                    accent="success"
                />
                <StatCard
                    label="1% collision risk"
                    value={result.safeCount1pct}
                    accent="warning"
                />
                <StatCard
                    label="50% collision risk"
                    value={result.safeCount50}
                    accent="error"
                />
            </div>

            {/* Details row */}
            <div className="grid grid-cols-2 gap-3">
                <div className="bg-gray-50 rounded-xl p-4 border border-gray-100">
                    <p className="text-xs font-semibold text-gray-600 mb-1">
                        Bits of entropy
                    </p>
                    <p className="text-xl font-semibold text-ink">{result.bitsOfEntropy}</p>
                </div>
                <div className="bg-gray-50 rounded-xl p-4 border border-gray-100">
                    <p className="text-xs font-semibold text-gray-600 mb-1">
                        Total space
                    </p>
                    <p className="text-sm font-semibold text-ink font-mono">{result.spaceSize}</p>
                </div>
            </div>
        </div>
    );
}

interface StatCardProps {
    label: string;
    value: string;
    accent: 'success' | 'warning' | 'error';
}

const ACCENT = {
    success: { dot: 'bg-success-500', text: 'text-success-700' },
    warning: { dot: 'bg-amber-400', text: 'text-amber-700' },
    error: { dot: 'bg-error-500', text: 'text-error-600' },
};

function StatCard({ label, value, accent }: StatCardProps) {
    const a = ACCENT[accent];
    return (
        <div className="panel p-4 space-y-2">
            <div className="flex items-center gap-2">
                <span className={cn('w-2 h-2 rounded-full shrink-0', a.dot)} />
                <span className="text-xs font-semibold text-gray-600 tracking-tight">{label}</span>
            </div>
            <p className={cn('text-base font-semibold font-mono leading-tight', a.text)}>{value}</p>
        </div>
    );
}
