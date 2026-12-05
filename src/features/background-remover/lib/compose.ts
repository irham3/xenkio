import { GRADIENTS } from '../constants';
import type { BackgroundType } from '../types';

/** CSS for the live preview layer behind the editing canvas. */
export function getBgStyle(bgType: BackgroundType, bgValue: string) {
    if (bgType === 'color') return { background: bgValue };
    if (bgType === 'gradient') {
        const grad = GRADIENTS.find((g) => g.id === bgValue);
        return { background: grad?.css || 'transparent' };
    }
    if (bgType === 'image')
        return { backgroundImage: `url(${bgValue})`, backgroundSize: 'cover', backgroundPosition: 'center' };
    return { background: 'transparent' };
}

/** Paints the chosen background onto a canvas, before the cut-out is drawn over it. */
export function drawBackground(
    ctx: CanvasRenderingContext2D,
    canvas: HTMLCanvasElement,
    bgType: BackgroundType,
    bgValue: string,
    bgImageFile: HTMLImageElement | null,
) {
    if (bgType === 'color') {
        ctx.fillStyle = bgValue;
        ctx.fillRect(0, 0, canvas.width, canvas.height);
    } else if (bgType === 'gradient') {
        const gradientData = GRADIENTS.find((g) => g.id === bgValue);
        if (gradientData) {
            let grad: CanvasGradient;
            const w = canvas.width;
            const h = canvas.height;

            switch (gradientData.direction) {
                case 'horizontal':
                    grad = ctx.createLinearGradient(0, 0, w, 0);
                    break;
                case 'vertical':
                    grad = ctx.createLinearGradient(0, 0, 0, h);
                    break;
                case 'diagonal-br':
                    grad = ctx.createLinearGradient(0, 0, w, h);
                    break;
                case 'diagonal-bl':
                    grad = ctx.createLinearGradient(w, 0, 0, h);
                    break;
                default:
                    grad = ctx.createLinearGradient(0, 0, w, 0);
            }

            // Assuming 2 stops for now based on constants
            if (gradientData.stops.length >= 2) {
                grad.addColorStop(0, gradientData.stops[0]);
                grad.addColorStop(1, gradientData.stops[1]);
            }

            ctx.fillStyle = grad;
            ctx.fillRect(0, 0, w, h);
        }
    } else if (bgType === 'image' && bgImageFile) {
        const imgRatio = bgImageFile.width / bgImageFile.height;
        const canvasRatio = canvas.width / canvas.height;
        let renderW, renderH, renderX, renderY;

        if (imgRatio > canvasRatio) {
            renderH = canvas.height;
            renderW = canvas.height * imgRatio;
            renderX = (canvas.width - renderW) / 2;
            renderY = 0;
        } else {
            renderW = canvas.width;
            renderH = canvas.width / imgRatio;
            renderX = 0;
            renderY = (canvas.height - renderH) / 2;
        }
        ctx.drawImage(bgImageFile, renderX, renderY, renderW, renderH);
    }
}
