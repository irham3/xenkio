'use client';

import { Stack, MagnifyingGlass, Columns, CaretLeft, CaretRight, CheckCircle, WarningCircle } from '@phosphor-icons/react/dist/ssr';
import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';
import { CompareViewMode } from '../types';

interface CompareControlsProps {
    viewMode: CompareViewMode;
    onViewModeChange: (mode: CompareViewMode) => void;
    opacity: number;
    onOpacityChange: (value: number) => void;
    currentPage: number;
    maxPages: number;
    onPageChange: (page: number) => void;
    diffPercentage?: number;
    onReset: () => void;
}

const MODES: { id: CompareViewMode; label: string; icon: React.ComponentType<{ className?: string }> }[] = [
    { id: 'ghost', label: 'Ghost overlay', icon: Stack },
    { id: 'diff', label: 'Pixel diff', icon: MagnifyingGlass },
    { id: 'sidebyside', label: 'Side by side', icon: Columns },
];

export function CompareControls({
    viewMode,
    onViewModeChange,
    opacity,
    onOpacityChange,
    currentPage,
    maxPages,
    onPageChange,
    diffPercentage,
    onReset,
}: CompareControlsProps) {
    return (
        <div className="space-y-5">
            {/* View Mode */}
            <div>
                <p className="text-xs font-semibold text-gray-600 mb-2">
                    View mode
                </p>
                <div className="flex flex-col gap-1.5">
                    {MODES.map(({ id, label, icon: Icon }) => (
                        <button
                            key={id}
                            type="button"
                            aria-pressed={viewMode === id}
                            onClick={() => onViewModeChange(id)}
                            className={cn(
                                'flex min-h-11 items-center gap-3 rounded-full px-4 text-left text-sm font-medium transition-colors',
                                viewMode === id
                                    ? 'bg-ink text-white'
                                    : 'bg-washi-deep text-gray-700 hover:text-ink'
                            )}
                        >
                            <Icon className="w-4 h-4 shrink-0"/>
                            {label}
                        </button>
                    ))}
                </div>
            </div>

            {/* Opacity slider, ghost mode only */}
            {viewMode === 'ghost' && (
                <div>
                    <div className="flex items-center justify-between mb-2">
                        <p className="text-xs font-semibold text-gray-600">
                            Overlay opacity
                        </p>
                        <span className="font-mono text-xs text-ink">
                            {Math.round(opacity * 100)}%
                        </span>
                    </div>
                    <input
                        type="range"
                        aria-label="Overlay opacity"
                        min={0}
                        max={100}
                        value={Math.round(opacity * 100)}
                        onChange={(e) => onOpacityChange(Number(e.target.value) / 100)}
                        className="h-11 w-full cursor-pointer accent-primary"
                    />
                    <div className="flex justify-between text-xs text-gray-600">
                        <span>A only</span>
                        <span>50/50</span>
                        <span>B only</span>
                    </div>
                </div>
            )}

            {/* Diff summary */}
            {diffPercentage !== undefined && (
                <div
                    className={cn(
                        'rounded-xl p-3 text-sm font-medium flex items-center gap-2',
                        diffPercentage > 5
                            ? 'bg-error-50 text-error-600 border border-error-500/30'
                            : diffPercentage > 0
                            ? 'bg-amber-50 text-amber-800 border border-amber-100'
                            : 'bg-success-50 text-success-700 border border-success-100'
                    )}
                >
                    {diffPercentage === 0
                        ? <CheckCircle className="w-4 h-4 shrink-0" weight="duotone" />
                        : <WarningCircle className="w-4 h-4 shrink-0" weight="duotone" />}
                    {diffPercentage === 0
                        ? 'No visible differences'
                        : `${diffPercentage.toFixed(2)}% pixels differ`}
                </div>
            )}

            {/* Page Navigation */}
            {maxPages > 1 && (
                <div>
                    <p className="text-xs font-semibold text-gray-600 mb-2">
                        Page
                    </p>
                    <div className="flex items-center gap-2">
                        <Button
                            variant="outline"
                            size="icon"
                            aria-label="Previous page"
                            disabled={currentPage <= 1}
                            onClick={() => onPageChange(currentPage - 1)}
                        >
                            <CaretLeft className="w-4 h-4"  weight="duotone"/>
                        </Button>
                        <span className="flex-1 text-center text-sm font-medium text-ink">
                            {currentPage} / {maxPages}
                        </span>
                        <Button
                            variant="outline"
                            size="icon"
                            aria-label="Next page"
                            disabled={currentPage >= maxPages}
                            onClick={() => onPageChange(currentPage + 1)}
                        >
                            <CaretRight className="w-4 h-4"  weight="duotone"/>
                        </Button>
                    </div>
                </div>
            )}

            <Button
                variant="outline"
                onClick={onReset}
                className="w-full hover:bg-error-50 hover:text-error-600"
            >
                Start over
            </Button>
        </div>
    );
}
