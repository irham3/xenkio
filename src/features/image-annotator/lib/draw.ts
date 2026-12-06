import type { Annotation, Point } from '../types';

// ─────────────────────────────────────────────────────────────────────────────
// Drawing helpers
// ─────────────────────────────────────────────────────────────────────────────

function hexToRgba(hex: string, alpha: number): string {
    const r = parseInt(hex.slice(1, 3), 16);
    const g = parseInt(hex.slice(3, 5), 16);
    const b = parseInt(hex.slice(5, 7), 16);
    return `rgba(${r},${g},${b},${alpha})`;
}

function drawArrow(ctx: CanvasRenderingContext2D, start: Point, end: Point, strokeWidth: number) {
    const headLen = Math.max(12, strokeWidth * 4);
    const angle = Math.atan2(end.y - start.y, end.x - start.x);
    ctx.beginPath();
    ctx.moveTo(start.x, start.y);
    ctx.lineTo(end.x, end.y);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(end.x, end.y);
    ctx.lineTo(end.x - headLen * Math.cos(angle - Math.PI / 6), end.y - headLen * Math.sin(angle - Math.PI / 6));
    ctx.moveTo(end.x, end.y);
    ctx.lineTo(end.x - headLen * Math.cos(angle + Math.PI / 6), end.y - headLen * Math.sin(angle + Math.PI / 6));
    ctx.stroke();
}

export function renderAnnotation(ctx: CanvasRenderingContext2D, ann: Annotation, imageEl: HTMLImageElement | null) {
    ctx.save();
    ctx.strokeStyle = ann.color;
    ctx.lineWidth = ann.strokeWidth;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';

    switch (ann.type) {
        case 'arrow': {
            drawArrow(ctx, ann.start, ann.end, ann.strokeWidth);
            break;
        }
        case 'rectangle': {
            const w = ann.end.x - ann.start.x;
            const h = ann.end.y - ann.start.y;
            if (ann.fill) {
                ctx.fillStyle = hexToRgba(ann.color, ann.fillOpacity);
                ctx.fillRect(ann.start.x, ann.start.y, w, h);
            }
            ctx.strokeRect(ann.start.x, ann.start.y, w, h);
            break;
        }
        case 'ellipse': {
            ctx.beginPath();
            ctx.ellipse(ann.center.x, ann.center.y, Math.abs(ann.radiusX), Math.abs(ann.radiusY), 0, 0, Math.PI * 2);
            if (ann.fill) {
                ctx.fillStyle = hexToRgba(ann.color, ann.fillOpacity);
                ctx.fill();
            }
            ctx.stroke();
            break;
        }
        case 'line': {
            ctx.beginPath();
            ctx.moveTo(ann.start.x, ann.start.y);
            ctx.lineTo(ann.end.x, ann.end.y);
            ctx.stroke();
            break;
        }
        case 'text': {
            ctx.font = `bold ${ann.fontSize}px ${ann.fontFamily}`;
            ctx.fillStyle = ann.color;
            const lines = ann.text.split('\n');
            lines.forEach((line, i) => {
                ctx.fillText(line, ann.position.x, ann.position.y + i * (ann.fontSize * 1.25));
            });
            break;
        }
        case 'freehand': {
            if (ann.points.length < 2) break;
            ctx.beginPath();
            ctx.moveTo(ann.points[0].x, ann.points[0].y);
            ann.points.forEach((p) => ctx.lineTo(p.x, p.y));
            ctx.stroke();
            break;
        }
        case 'sensor': {
            if (!imageEl) break;
            const x = Math.min(ann.start.x, ann.end.x);
            const y = Math.min(ann.start.y, ann.end.y);
            const w = Math.abs(ann.end.x - ann.start.x);
            const h = Math.abs(ann.end.y - ann.start.y);
            if (w < 1 || h < 1) break;

            // Pixelate instead of ctx.filter blur: Safari ignores canvas filters and would leave the area readable.
            // The canvas equals the natural size unless a very large photo was scaled down to fit it.
            const sx = imageEl.naturalWidth / ctx.canvas.width;
            const sy = imageEl.naturalHeight / ctx.canvas.height;
            const block = Math.max(10, Math.min(w, h) / 4, Math.max(ctx.canvas.width, ctx.canvas.height) / 80);
            const tiny = document.createElement('canvas');
            tiny.width = Math.max(1, Math.ceil(w / block));
            tiny.height = Math.max(1, Math.ceil(h / block));
            const tctx = tiny.getContext('2d');
            if (!tctx) break;
            tctx.drawImage(imageEl, x * sx, y * sy, w * sx, h * sy, 0, 0, tiny.width, tiny.height);
            ctx.save();
            ctx.imageSmoothingEnabled = false;
            ctx.drawImage(tiny, 0, 0, tiny.width, tiny.height, x, y, w, h);
            ctx.restore();

            ctx.save();
            ctx.strokeStyle = 'rgba(0,0,0,0.1)';
            ctx.lineWidth = 1;
            ctx.strokeRect(x, y, w, h);
            ctx.restore();
            break;
        }
    }
    ctx.restore();
}

// ─────────────────────────────────────────────────────────────────────────────
// Selection Helpers
// ─────────────────────────────────────────────────────────────────────────────

export function getBoundingBox(ann: Annotation) {
    let minX = Infinity,
        minY = Infinity,
        maxX = -Infinity,
        maxY = -Infinity;
    const addPt = (x: number, y: number) => {
        if (x < minX) minX = x;
        if (x > maxX) maxX = x;
        if (y < minY) minY = y;
        if (y > maxY) maxY = y;
    };
    switch (ann.type) {
        case 'arrow':
        case 'line':
        case 'rectangle':
        case 'sensor':
            addPt(ann.start.x, ann.start.y);
            addPt(ann.end.x, ann.end.y);
            break;
        case 'ellipse':
            addPt(ann.center.x - ann.radiusX, ann.center.y - ann.radiusY);
            addPt(ann.center.x + ann.radiusX, ann.center.y + ann.radiusY);
            break;
        case 'freehand':
            ann.points.forEach((p) => addPt(p.x, p.y));
            break;
        case 'text':
            addPt(ann.position.x, ann.position.y - ann.fontSize);
            addPt(ann.position.x + ann.text.length * ann.fontSize * 0.6, ann.position.y);
            break;
    }
    const padding = Math.max(10, ann.strokeWidth || 3);
    return { minX: minX - padding, minY: minY - padding, maxX: maxX + padding, maxY: maxY + padding };
}

export function hitTest(pt: Point, ann: Annotation): boolean {
    const box = getBoundingBox(ann);
    return pt.x >= box.minX && pt.x <= box.maxX && pt.y >= box.minY && pt.y <= box.maxY;
}
