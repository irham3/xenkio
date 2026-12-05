import { useCallback } from 'react';
import type { RefObject } from 'react';
import { toast } from 'sonner';
import { drawLabel, getMeasurementLabel, rectFromPoints } from '../lib/measurement';
import type { CalibrationUnit, ImageInfo, Measurement } from '../lib/measurement';

export function useExportImage(
    imageRef: RefObject<HTMLImageElement | null>,
    imageInfo: ImageInfo | null,
    measurements: Measurement[],
    unitPerPixel: number | null,
    unit: CalibrationUnit,
) {
    return useCallback(() => {
        if (!imageRef.current || !imageInfo) return;

        const canvas = document.createElement('canvas');
        canvas.width = imageInfo.width;
        canvas.height = imageInfo.height;
        const ctx = canvas.getContext('2d');
        if (!ctx) {
            toast.error('Unable to export image');
            return;
        }

        ctx.drawImage(imageRef.current, 0, 0, imageInfo.width, imageInfo.height);

        const scale = Math.max(1, imageInfo.width / 1600);

        measurements.forEach((measurement) => {
            ctx.save();
            ctx.strokeStyle = measurement.color;
            ctx.fillStyle = measurement.color;
            ctx.lineWidth = 2 * scale;
            ctx.lineCap = 'round';
            ctx.lineJoin = 'round';

            const label = getMeasurementLabel(measurement, unitPerPixel, unit);
            if (measurement.shape === 'line') {
                const { start, end } = measurement;
                ctx.beginPath();
                ctx.moveTo(start.x, start.y);
                ctx.lineTo(end.x, end.y);
                ctx.stroke();
                for (const point of [start, end]) {
                    ctx.beginPath();
                    ctx.arc(point.x, point.y, 4 * scale, 0, Math.PI * 2);
                    ctx.fill();
                }
                drawLabel(ctx, label, (start.x + end.x) / 2, (start.y + end.y) / 2, measurement.color, scale);
            } else {
                const rect = rectFromPoints(measurement.start, measurement.end);
                ctx.strokeRect(rect.x, rect.y, rect.width, rect.height);
                drawLabel(ctx, label, rect.x + rect.width / 2, rect.y, measurement.color, scale);
            }

            ctx.restore();
        });

        canvas.toBlob((blob) => {
            if (!blob) {
                toast.error('This image is too large to export');
                return;
            }
            const url = URL.createObjectURL(blob);
            const link = document.createElement('a');
            link.href = url;
            link.download = 'screen-ruler-measurement.png';
            link.click();
            // Revoking in the same tick cancels the download in some browsers.
            setTimeout(() => URL.revokeObjectURL(url), 1000);
        }, 'image/png');
    }, [imageRef, imageInfo, measurements, unit, unitPerPixel]);
}
