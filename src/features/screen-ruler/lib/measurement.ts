export type Point = {
    x: number;
    y: number;
};

export type MeasurementMode = 'line' | 'box' | 'calibrate';

export type MeasurementShape = 'line' | 'box';

export type CalibrationUnit = 'mm' | 'cm' | 'in';

export type Measurement = {
    id: number;
    shape: MeasurementShape;
    start: Point;
    end: Point;
    color: string;
};

export type ImageInfo = {
    name: string;
    width: number;
    height: number;
};

export type CalibrationReference = {
    start: Point;
    end: Point;
    pixels: number;
};

export const MEASUREMENT_COLORS = ['#0EA5E9', '#F97316', '#22C55E', '#8B5CF6', '#EF4444'];

export const ZOOM_MIN = 0.1;

export const ZOOM_MAX = 4;

export function distanceBetween(start: Point, end: Point): number {
    return Math.hypot(end.x - start.x, end.y - start.y);
}

export function rectFromPoints(start: Point, end: Point) {
    const x = Math.min(start.x, end.x);
    const y = Math.min(start.y, end.y);
    const width = Math.abs(end.x - start.x);
    const height = Math.abs(end.y - start.y);

    return { x, y, width, height };
}

export function formatNumber(value: number): string {
    if (!Number.isFinite(value)) return '0';
    if (Math.abs(value) >= 100) return value.toFixed(1);
    if (Math.abs(value) >= 10) return value.toFixed(2);
    return value.toFixed(3);
}

/** Accepts a comma or a dot as the decimal mark; anything else is invalid. */
export function parseDistance(input: string): number | null {
    const value = Number(input.trim().replace(',', '.'));
    return Number.isFinite(value) && value > 0 ? value : null;
}

export function isCalibrationUnit(value: string): value is CalibrationUnit {
    return value === 'mm' || value === 'cm' || value === 'in';
}

export function formatPixels(value: number): string {
    return `${Math.round(value)} px`;
}

export function getRulerStep(zoom: number): number {
    const target = 90 / zoom;
    const steps = [10, 25, 50, 100, 250, 500, 1000, 2000, 5000];
    return steps.find((step) => step >= target) ?? 10000;
}

export function getMeasurementLabel(
    measurement: Pick<Measurement, 'shape' | 'start' | 'end'>,
    unitPerPixel: number | null,
    unit: CalibrationUnit,
): string {
    if (measurement.shape === 'line') {
        const pixels = distanceBetween(measurement.start, measurement.end);
        return unitPerPixel
            ? `${formatNumber(pixels * unitPerPixel)} ${unit}`
            : formatPixels(pixels);
    }

    const rect = rectFromPoints(measurement.start, measurement.end);
    if (!unitPerPixel) {
        return `${Math.round(rect.width)} x ${Math.round(rect.height)} px`;
    }

    return `${formatNumber(rect.width * unitPerPixel)} x ${formatNumber(rect.height * unitPerPixel)} ${unit}`;
}

export function getMeasurementDetails(
    measurement: Measurement,
    unitPerPixel: number | null,
    unit: CalibrationUnit,
) {
    if (measurement.shape === 'line') {
        const pixels = distanceBetween(measurement.start, measurement.end);
        return {
            primary: unitPerPixel
                ? `${formatNumber(pixels * unitPerPixel)} ${unit}`
                : formatPixels(pixels),
            secondary: formatPixels(pixels),
        };
    }

    const rect = rectFromPoints(measurement.start, measurement.end);
    if (!unitPerPixel) {
        return {
            primary: `${Math.round(rect.width)} x ${Math.round(rect.height)} px`,
            secondary: `${Math.round(rect.width * rect.height)} px2`,
        };
    }

    const width = rect.width * unitPerPixel;
    const height = rect.height * unitPerPixel;
    return {
        primary: `${formatNumber(width)} x ${formatNumber(height)} ${unit}`,
        secondary: `${formatNumber(width * height)} ${unit}2`,
    };
}

export function buildMarks(size: number, step: number): number[] {
    const markCount = Math.floor(size / step);
    return Array.from({ length: markCount + 1 }, (_, index) => index * step);
}

export function drawLabel(
    ctx: CanvasRenderingContext2D,
    text: string,
    x: number,
    y: number,
    color: string,
    scale: number,
) {
    ctx.save();
    ctx.font = `600 ${16 * scale}px ${getComputedStyle(document.body).fontFamily}`;
    const width = ctx.measureText(text).width + 16 * scale;
    const height = 26 * scale;
    const margin = 8 * scale;
    const left = Math.max(margin, Math.min(x, ctx.canvas.width - width - margin));
    const top = Math.max(margin, Math.min(y - height - margin, ctx.canvas.height - height - margin));

    ctx.fillStyle = 'rgba(255,255,255,0.94)';
    ctx.strokeStyle = color;
    ctx.lineWidth = 2 * scale;
    ctx.beginPath();
    // roundRect is missing from older browsers.
    if (typeof ctx.roundRect === 'function') ctx.roundRect(left, top, width, height, 6 * scale);
    else ctx.rect(left, top, width, height);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#111827';
    ctx.fillText(text, left + 8 * scale, top + 18 * scale);
    ctx.restore();
}
