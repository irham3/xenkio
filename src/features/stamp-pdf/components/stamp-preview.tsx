import { useEffect, useRef } from 'react';
import { drawStamp } from '../lib/stamp-renderer';
import type { PDFStamp } from '../types';

export function StampPreview({ stamp }: { stamp: PDFStamp }) {
    const canvasRef = useRef<HTMLCanvasElement>(null);

    useEffect(() => {
        if (canvasRef.current) drawStamp(canvasRef.current, stamp);
    }, [stamp]);

    return (
        <canvas
            ref={canvasRef}
            className="pointer-events-none block h-full w-full"
            style={{ opacity: stamp.opacity }}
        />
    );
}
