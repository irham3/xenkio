import { useMemo } from 'react';
import { distanceBetween, formatPixels, getMeasurementLabel } from '../lib/measurement';
import type {
    CalibrationReference,
    CalibrationUnit,
    Measurement,
    MeasurementMode,
    MeasurementShape,
    Point,
} from '../lib/measurement';

export interface Draft {
    shape: MeasurementMode;
    start: Point;
    end: Point;
    color: string;
}

export interface RenderedItem {
    id: string | number;
    shape: MeasurementShape | 'calibrate';
    start: Point;
    end: Point;
    color: string;
    label: string;
    isDraft?: boolean;
}

export function useRenderedItems(
    measurements: Measurement[],
    calibrationReference: CalibrationReference | null,
    draft: Draft | null,
    knownDistance: string,
    unit: CalibrationUnit,
    unitPerPixel: number | null,
) {
    return useMemo(() => {
        const allItems: RenderedItem[] = measurements.map((measurement) => ({
            id: measurement.id,
            shape: measurement.shape,
            start: measurement.start,
            end: measurement.end,
            color: measurement.color,
            label: getMeasurementLabel(measurement, unitPerPixel, unit),
        }));

        if (calibrationReference) {
            allItems.push({
                id: 'calibration-reference',
                shape: 'calibrate',
                start: calibrationReference.start,
                end: calibrationReference.end,
                color: '#F97316',
                label: unitPerPixel
                    ? `${knownDistance || '0'} ${unit} reference`
                    : `${formatPixels(calibrationReference.pixels)} reference`,
            });
        }

        if (draft) {
            allItems.push({
                id: 'draft',
                shape: draft.shape,
                start: draft.start,
                end: draft.end,
                color: draft.color,
                label:
                    draft.shape === 'calibrate'
                        ? formatPixels(distanceBetween(draft.start, draft.end))
                        : getMeasurementLabel(
                              { shape: draft.shape, start: draft.start, end: draft.end },
                              unitPerPixel,
                              unit,
                          ),
                isDraft: true,
            });
        }

        return allItems;
    }, [calibrationReference, draft, knownDistance, measurements, unit, unitPerPixel]);
}
