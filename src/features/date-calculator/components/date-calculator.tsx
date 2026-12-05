'use client';

import { cn } from '@/lib/utils';
import { MODE_OPTIONS } from '../constants';
import { useDateCalculator } from '../hooks/use-date-calculator';
import { AddSubtractInputs } from './add-subtract-inputs';
import { AddSubtractResult } from './add-subtract-result';
import { DifferenceInputs } from './difference-inputs';
import { DifferenceResult } from './difference-result';
import { DifferenceStats } from './difference-stats';

export function DateCalculator() {
    const calc = useDateCalculator();
    const { mode, setMode, dateDifference } = calc;

    return (
        <div className="w-full space-y-6">
            {/* Mode Tabs */}
            <div className="flex gap-2 bg-washi-deep rounded-full p-1 [&_button]:min-h-11 [&_button]:rounded-full">
                {MODE_OPTIONS.map((opt) => {
                    const Icon = opt.icon;
                    const active = mode === opt.key;
                    return (
                        <button
                            key={opt.key}
                            type="button"
                            aria-pressed={active}
                            onClick={() => setMode(opt.key)}
                            className={cn(
                                'flex-1 flex items-center justify-center gap-2 px-4 py-2.5 text-sm font-medium rounded-lg transition-colors',
                                active
                                    ? 'bg-ink text-white'
                                    : 'text-gray-600 hover:text-gray-700'
                            )}
                        >
                            <Icon className="w-4 h-4"/>
                            {opt.label}
                        </button>
                    );
                })}
            </div>
            {mode === 'difference' && (
                <div className="panel overflow-hidden">
                    <div className="grid lg:grid-cols-5 gap-0">
                        <DifferenceInputs {...calc} />
                        <DifferenceResult {...calc} />
                    </div>
                </div>
            )}

            {mode === 'add-subtract' && (
                <div className="panel overflow-hidden">
                    <div className="grid lg:grid-cols-5 gap-0">
                        <AddSubtractInputs {...calc} />
                        <AddSubtractResult {...calc} />
                    </div>
                </div>
            )}

            {mode === 'difference' && dateDifference && <DifferenceStats dateDifference={dateDifference} />}
        </div>
    );
}
