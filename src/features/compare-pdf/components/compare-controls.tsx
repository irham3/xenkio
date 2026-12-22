'use client';

import { CaretLeft, CaretRight } from '@phosphor-icons/react/dist/ssr';
import { Choices } from '@/components/tools/spread';
import { Slider } from '@/components/ui/slider';
import { CompareViewMode } from '../types';

interface CompareControlsProps {
    viewMode: CompareViewMode;
    onViewModeChange: (mode: CompareViewMode) => void;
    opacity: number;
    onOpacityChange: (value: number) => void;
    currentPage: number;
    maxPages: number;
    onPageChange: (page: number) => void;
}

const MODES: { value: CompareViewMode; label: string }[] = [
    { value: 'ghost', label: 'Ghost overlay' },
    { value: 'diff', label: 'Pixel diff' },
    { value: 'sidebyside', label: 'Side by side' },
];

export function CompareControls({
    viewMode,
    onViewModeChange,
    opacity,
    onOpacityChange,
    currentPage,
    maxPages,
    onPageChange,
}: CompareControlsProps) {
    return (
        <div className="space-y-4">
            <div>
                <h2 className="text-xl font-semibold text-ink">View</h2>
                <Choices
                    legend="View mode"
                    name="compare-view"
                    value={viewMode}
                    options={MODES}
                    onChange={onViewModeChange}
                    className="[&>div]:flex-col"
                />
            </div>

            {viewMode === 'ghost' && (
                <div>
                    <div className="flex items-center justify-between font-medium text-ink">
                        <p>Overlay opacity</p>
                        <span className="tabular-nums">{Math.round(opacity * 100)}%</span>
                    </div>
                    <Slider
                        aria-label="Overlay opacity"
                        min={0}
                        max={100}
                        value={[Math.round(opacity * 100)]}
                        onValueChange={([v]) => onOpacityChange(v / 100)}
                        className="min-h-11"
                    />
                    <div className="flex justify-between text-[0.9375rem] text-gray-600">
                        <span>A only</span>
                        <span>B only</span>
                    </div>
                </div>
            )}

            {maxPages > 1 && (
                <div className="flex items-center gap-3 border-t border-dashed border-gray-300 pt-4">
                    <button
                        type="button"
                        className="btn-secondary size-11 p-0"
                        aria-label="Previous page"
                        disabled={currentPage <= 1}
                        onClick={() => onPageChange(currentPage - 1)}
                    >
                        <CaretLeft className="size-4" weight="bold" aria-hidden="true" />
                    </button>
                    <span className="flex-1 text-center font-medium text-ink tabular-nums">
                        Page {currentPage} / {maxPages}
                    </span>
                    <button
                        type="button"
                        className="btn-secondary size-11 p-0"
                        aria-label="Next page"
                        disabled={currentPage >= maxPages}
                        onClick={() => onPageChange(currentPage + 1)}
                    >
                        <CaretRight className="size-4" weight="bold" aria-hidden="true" />
                    </button>
                </div>
            )}
        </div>
    );
}
