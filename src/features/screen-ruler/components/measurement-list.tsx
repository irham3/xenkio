import { Minus, Ruler, Trash } from '@phosphor-icons/react/dist/ssr';
import { Button } from '@/components/ui/button';
import { EmptyState as NoResults } from '@/components/shared';
import { getMeasurementDetails } from '../lib/measurement';
import type { CalibrationUnit, Measurement } from '../lib/measurement';

interface MeasurementListProps {
    measurements: Measurement[];
    unitPerPixel: number | null;
    unit: CalibrationUnit;
    onRemove: (id: number) => void;
    onClear: () => void;
}

export function MeasurementList({ measurements, unitPerPixel, unit, onRemove, onClear }: MeasurementListProps) {
    return (
        <div className="rounded-xl border border-gray-200 bg-white p-4 space-y-4">
            <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                    <Ruler className="w-5 h-5 text-primary" weight="duotone" />
                    <h2 className="font-semibold text-ink">Measurements</h2>
                </div>
                <span className="text-xs font-mono text-gray-600">
                    {measurements.length}
                </span>
            </div>

            {measurements.length === 0 ? (
                <NoResults className="min-h-16 py-4">No measurements yet</NoResults>
            ) : (
                <div className="space-y-2 max-h-[280px] overflow-auto pr-1 scrollbar-themed">
                    {measurements.map((measurement) => {
                        const details = getMeasurementDetails(measurement, unitPerPixel, unit);
                        return (
                            <div
                                key={measurement.id}
                                className="rounded-lg border border-gray-200 p-3 flex items-start gap-3"
                            >
                                <span
                                    className="mt-1 h-3 w-3 rounded-full shrink-0"
                                    style={{ backgroundColor: measurement.color }}
                                />
                                <div className="min-w-0 flex-1">
                                    <div className="flex items-center gap-2">
                                        <p className="text-sm font-semibold text-ink">
                                            M{measurement.id}
                                        </p>
                                        <span className="text-xs text-gray-600">
                                            {measurement.shape}
                                        </span>
                                    </div>
                                    <p className="text-sm font-mono text-ink mt-1">
                                        {details.primary}
                                    </p>
                                    <p className="text-xs text-gray-600 mt-0.5">
                                        {details.secondary}
                                    </p>
                                </div>
                                <button
                                    type="button"
                                    title="Delete measurement"
                        aria-label="Delete measurement"
                                    onClick={() => onRemove(measurement.id)}
                                    className="w-11 h-11 rounded-lg border border-gray-200 flex items-center justify-center text-gray-600 hover:text-error-600 hover:bg-error-50 hover:border-error-500/20"
                                >
                                    <Trash className="w-4 h-4" weight="duotone" />
                                </button>
                            </div>
                        );
                    })}
                </div>
            )}

            <div className="grid">
                <Button
                    type="button"
                    variant="outline"
                    onClick={onClear}
                    disabled={measurements.length === 0}
                    className="gap-2"
                >
                    <Minus className="w-4 h-4" weight="duotone" />
                    Clear
                </Button>
            </div>
        </div>
    );
}
