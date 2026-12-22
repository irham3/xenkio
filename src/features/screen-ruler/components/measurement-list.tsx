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
        <section aria-labelledby="measurements-heading">
            <div className="flex min-h-11 items-center justify-between gap-4">
                <h2 id="measurements-heading" className="text-lg font-semibold text-ink">
                    Measurements ({measurements.length})
                </h2>
                <button type="button" onClick={onClear} disabled={measurements.length === 0} className="link-action">
                    Clear
                </button>
            </div>

            {measurements.length === 0 ? (
                <p className="text-gray-600">No measurements yet. Drag across the picture to make one</p>
            ) : (
                <ul className="scrollbar-themed max-h-80 overflow-auto">
                    {measurements.map((measurement) => {
                        const details = getMeasurementDetails(measurement, unitPerPixel, unit);
                        return (
                            <li
                                key={measurement.id}
                                className="flex items-start gap-3 border-b border-dashed border-gray-300 py-2"
                            >
                                <span
                                    className="mt-1.5 size-3 shrink-0 rounded-full"
                                    style={{ backgroundColor: measurement.color }}
                                />
                                <div className="min-w-0 flex-1">
                                    <p className="font-mono text-lg text-ink">{details.primary}</p>
                                    <p className="text-[0.9375rem] text-gray-600">
                                        M{measurement.id} {measurement.shape}, {details.secondary}
                                    </p>
                                </div>
                                <button
                                    type="button"
                                    aria-label="Delete measurement"
                                    onClick={() => onRemove(measurement.id)}
                                    className="link-action min-w-11"
                                >
                                    Delete
                                </button>
                            </li>
                        );
                    })}
                </ul>
            )}
        </section>
    );
}
