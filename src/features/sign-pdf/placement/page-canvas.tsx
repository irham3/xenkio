import { useEffect, useRef, useState } from 'react';
import type { PDFDocumentProxy, RenderTask } from 'pdfjs-dist';
import { cn } from '@/lib/utils';

// iOS Safari refuses canvases above roughly 16.7 million pixels.
const MAX_CANVAS_PIXELS = 16_000_000;

/** Renders one page at the size it is displayed, once it scrolls into view. */
export function PageCanvas({
    doc,
    pageIndex,
    rotation = 0,
    className,
}: {
    doc: PDFDocumentProxy;
    pageIndex: number;
    /** Extra clockwise degrees on top of the page's own rotation. */
    rotation?: number;
    className?: string;
}) {
    const canvasRef = useRef<HTMLCanvasElement>(null);
    const [width, setWidth] = useState(0);
    const [visible, setVisible] = useState(false);
    const [failed, setFailed] = useState(false);

    useEffect(() => {
        const canvas = canvasRef.current;
        if (!canvas) return;
        const resize = new ResizeObserver(([entry]) => setWidth(Math.round(entry.contentRect.width)));
        const intersection = new IntersectionObserver((entries) => {
            if (entries.some((entry) => entry.isIntersecting)) setVisible(true);
        });
        resize.observe(canvas);
        intersection.observe(canvas);
        return () => {
            resize.disconnect();
            intersection.disconnect();
        };
    }, []);

    useEffect(() => {
        if (!visible || width === 0) return;
        let cancelled = false;
        let task: RenderTask | undefined;

        const render = async () => {
            const page = await doc.getPage(pageIndex + 1);
            if (cancelled) return;
            const turn = (page.rotate + rotation) % 360;
            const base = page.getViewport({ scale: 1, rotation: turn });
            const scale = Math.min(
                (width * window.devicePixelRatio) / base.width,
                Math.sqrt(MAX_CANVAS_PIXELS / (base.width * base.height)),
            );
            const viewport = page.getViewport({ scale, rotation: turn });
            // Draw off screen so a re-render never flashes or shares a canvas with a cancelled task.
            const buffer = document.createElement('canvas');
            buffer.width = Math.ceil(viewport.width);
            buffer.height = Math.ceil(viewport.height);
            task = page.render({ canvas: buffer, viewport });
            await task.promise;
            const canvas = canvasRef.current;
            if (cancelled || !canvas) return;
            canvas.width = buffer.width;
            canvas.height = buffer.height;
            canvas.getContext('2d')?.drawImage(buffer, 0, 0);
            buffer.width = 0;
            setFailed(false);
        };

        render().catch((error: unknown) => {
            if (cancelled) return;
            console.error(error);
            setFailed(true);
        });

        return () => {
            cancelled = true;
            task?.cancel();
        };
    }, [doc, pageIndex, rotation, width, visible]);

    return (
        <>
            <canvas
                ref={canvasRef}
                role="img"
                aria-label={`Page ${pageIndex + 1}`}
                className={cn('pointer-events-none block h-full w-full select-none', className)}
            />
            {failed && (
                <span role="alert" className="absolute inset-0 flex items-center justify-center text-xs text-error-600">
                    Preview unavailable
                </span>
            )}
        </>
    );
}
