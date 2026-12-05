'use client';

import { useState } from 'react';
import dynamic from 'next/dynamic';
const SimpleSplitCalculator = dynamic(
    () => import('@/features/split-bill/components/simple-split-calculator').then((mod) => mod.SimpleSplitCalculator),
    { ssr: false },
);

const SplitBillCalculator = dynamic(
    () => import('@/features/split-bill/components/split-bill-calculator').then((mod) => mod.SplitBillCalculator),
    {
        ssr: false,
        loading: () => (
            <div className="flex flex-col items-center justify-center min-h-100 w-full max-w-350 mx-auto panel p-12">
                <span className="mb-6 h-10 w-10 rounded-full border-4 border-primary-100 border-t-primary animate-spin"></span>
                <p className="text-sm text-gray-600">Loading calculator...</p>
            </div>
        ),
    },
);

export default function SplitBillClient() {
    const [mode, setMode] = useState<'advanced' | 'simple'>('advanced');

    return (
        <div className="w-full max-w-350 mx-auto space-y-6">
            <div className="flex justify-center mb-6">
                <div className="flex bg-washi-deep p-1.5 rounded-full [&_button]:min-h-11 [&_button]:rounded-full">
                    <button
                        type="button"
                        aria-pressed={mode === 'advanced'}
                        onClick={() => setMode('advanced')}
                        className={`px-6 py-2.5 text-sm font-semibold transition-colors ${mode === 'advanced' ? 'bg-solid text-white' : 'text-gray-600 hover:text-ink'}`}
                    >
                        Advanced split
                    </button>
                    <button
                        type="button"
                        aria-pressed={mode === 'simple'}
                        onClick={() => setMode('simple')}
                        className={`px-6 py-2.5 text-sm font-semibold transition-colors ${mode === 'simple' ? 'bg-solid text-white' : 'text-gray-600 hover:text-ink'}`}
                    >
                        Simple split
                    </button>
                </div>
            </div>

            <div className="transition-colors duration-500">
                {/* Both stay mounted so switching tabs never discards what was typed. */}
                <div hidden={mode !== 'advanced'}>
                    <SplitBillCalculator />
                </div>
                <div hidden={mode !== 'simple'}>
                    <SimpleSplitCalculator />
                </div>
            </div>
        </div>
    );
}
