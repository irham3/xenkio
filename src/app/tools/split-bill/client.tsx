'use client';

import { useState } from 'react';
import dynamic from 'next/dynamic';
import { Choices } from '@/components/tools/spread';

const SimpleSplitCalculator = dynamic(
    () => import('@/features/split-bill/components/simple-split-calculator').then((mod) => mod.SimpleSplitCalculator),
    { ssr: false },
);

const SplitBillCalculator = dynamic(
    () => import('@/features/split-bill/components/split-bill-calculator').then((mod) => mod.SplitBillCalculator),
    { ssr: false, loading: () => <p className="py-12 text-gray-600">Loading calculator…</p> },
);

const MODES = [
    { value: 'advanced', label: 'Item by item' },
    { value: 'simple', label: 'Equal shares' },
] as const;

export default function SplitBillClient() {
    const [mode, setMode] = useState<'advanced' | 'simple'>('advanced');
    // Both copies of the choice stay in the page, so each needs its own radio group name
    const modes = (name: string) => (
        <Choices legend="How to split" name={name} value={mode} options={MODES} onChange={setMode} />
    );

    return (
        <>
            {/* Both stay mounted so switching never discards what was typed. */}
            <div hidden={mode !== 'advanced'}>
                <SplitBillCalculator modes={modes('split-mode-items')} />
            </div>
            <div hidden={mode !== 'simple'}>
                <SimpleSplitCalculator modes={modes('split-mode-equal')} />
            </div>
        </>
    );
}
