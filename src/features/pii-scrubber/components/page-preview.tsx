'use client';

import { useEffect, useRef } from 'react';
import { cn } from '@/lib/utils';
import type { Sheet } from '../lib/sheets';
import type { Finding } from './types';

/** A page with its findings on it; a click on a box keeps or hides it. */
export function PagePreview({
    sheet,
    findings,
    onToggle,
}: {
    sheet: Sheet;
    findings: Finding[];
    onToggle: (id: string) => void;
}) {
    const holder = useRef<HTMLDivElement>(null);

    useEffect(() => {
        // A canvas of its own for each page, so that two pages never draw into one.
        const canvas = document.createElement('canvas');
        canvas.className = 'block w-full';
        holder.current?.replaceChildren(canvas);
        void sheet.draw(canvas, Math.min(2, 1400 / sheet.width)).catch(() => undefined);
    }, [sheet]);

    const percent = (value: number, of: number) => `${(value / of) * 100}%`;

    return (
        <div className="relative overflow-hidden rounded-xl border border-gray-200 bg-white">
            <div ref={holder} />
            {findings.map(({ id, rect, text, on }) => (
                <button
                    key={id}
                    type="button"
                    aria-pressed={on}
                    aria-label={`Hide ${text}`}
                    onClick={() => onToggle(id)}
                    className={cn(
                        'absolute border-2',
                        on ? 'border-black bg-black/85' : 'border-dashed border-error-500',
                    )}
                    style={{
                        left: percent(rect.x, sheet.width),
                        top: percent(rect.y, sheet.height),
                        width: percent(rect.width, sheet.width),
                        height: percent(rect.height, sheet.height),
                    }}
                />
            ))}
        </div>
    );
}
