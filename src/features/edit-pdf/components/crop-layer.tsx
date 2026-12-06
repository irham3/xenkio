import { useRef, useState, type PointerEvent } from 'react';
import type { PageInfo } from '@/features/sign-pdf/placement';
import type { Crop } from '../types';

interface Point {
    x: number;
    y: number;
}

const pct = (value: number, total: number) => `${(value / total) * 100}%`;

/** Dims what a crop leaves out. Pointer events pass through. */
export function CropShade({ page, crop }: { page: PageInfo; crop: Crop }) {
    const right = crop.x + crop.width;
    const bottom = crop.y + crop.height;
    const shade = 'pointer-events-none absolute bg-ink/45';
    return (
        <div aria-hidden="true" className="pointer-events-none absolute inset-0 z-[50]">
            <div className={shade} style={{ left: 0, top: 0, width: '100%', height: pct(crop.y, page.height) }} />
            <div className={shade} style={{ left: 0, top: pct(bottom, page.height), width: '100%', bottom: 0 }} />
            <div
                className={shade}
                style={{
                    left: 0,
                    top: pct(crop.y, page.height),
                    width: pct(crop.x, page.width),
                    height: pct(crop.height, page.height),
                }}
            />
            <div
                className={shade}
                style={{
                    left: pct(right, page.width),
                    top: pct(crop.y, page.height),
                    right: 0,
                    height: pct(crop.height, page.height),
                }}
            />
            <div
                className="absolute border border-dashed border-white"
                style={{
                    left: pct(crop.x, page.width),
                    top: pct(crop.y, page.height),
                    width: pct(crop.width, page.width),
                    height: pct(crop.height, page.height),
                }}
            />
        </div>
    );
}

interface CropLayerProps {
    page: PageInfo;
    onCrop: (a: Point, b: Point) => void;
}

/** A transparent sheet over the page that turns a drag into the area to keep. */
export function CropLayer({ page, onCrop }: CropLayerProps) {
    const ref = useRef<HTMLDivElement>(null);
    const [drag, setDrag] = useState<{ from: Point; to: Point } | null>(null);

    const point = (e: PointerEvent): Point => {
        const rect = ref.current!.getBoundingClientRect();
        return {
            x: ((e.clientX - rect.left) / rect.width) * page.width,
            y: ((e.clientY - rect.top) / rect.height) * page.height,
        };
    };

    return (
        <div
            ref={ref}
            className="absolute inset-0 z-[60] cursor-crosshair touch-none"
            onPointerDown={(e) => {
                if (e.button !== 0) return;
                e.currentTarget.setPointerCapture(e.pointerId);
                const from = point(e);
                setDrag({ from, to: from });
            }}
            onPointerMove={(e) => drag && setDrag({ ...drag, to: point(e) })}
            onPointerUp={() => {
                if (drag) onCrop(drag.from, drag.to);
                setDrag(null);
            }}
            onPointerCancel={() => setDrag(null)}
        >
            {drag && (
                <div
                    className="pointer-events-none absolute border border-primary bg-primary/10"
                    style={{
                        left: pct(Math.min(drag.from.x, drag.to.x), page.width),
                        top: pct(Math.min(drag.from.y, drag.to.y), page.height),
                        width: pct(Math.abs(drag.to.x - drag.from.x), page.width),
                        height: pct(Math.abs(drag.to.y - drag.from.y), page.height),
                    }}
                />
            )}
        </div>
    );
}
