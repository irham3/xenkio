import { useEffect, useRef, useState, type RefObject } from 'react';
import { readQrMatrix, isSvgScannable } from '../lib/qr-export';

type QrLevel = 'L' | 'M' | 'Q' | 'H';

/** Pairs with a hidden <QRCodeSVG ref={sourceRef} marginSize={0}> and exposes its module matrix. */
export function useQrMatrix(value: string, level: QrLevel) {
    const sourceRef = useRef<SVGSVGElement>(null);
    const [matrix, setMatrix] = useState<boolean[][]>([]);

    useEffect(() => {
        const rafId = requestAnimationFrame(() => setMatrix(readQrMatrix(sourceRef.current) ?? []));
        return () => cancelAnimationFrame(rafId);
    }, [value, level]);

    return { sourceRef, matrix };
}

export type ScanStatus = 'idle' | 'checking' | 'ok' | 'fail';

/** Debounced decode-back check of the rendered SVG; re-runs when the design config or matrix identity changes. */
export function useScannability(
    svgRef: RefObject<SVGSVGElement | null>,
    quietZoneColor: string,
    enabled: boolean,
    design: object,
    matrix: boolean[][],
) {
    const [status, setStatus] = useState<ScanStatus>('idle');

    useEffect(() => {
        let cancelled = false;
        const rafId = requestAnimationFrame(() => setStatus(enabled ? 'checking' : 'idle'));
        const timeoutId = setTimeout(() => {
            const svg = svgRef.current;
            if (!enabled || !svg) return;
            isSvgScannable(svg, quietZoneColor)
                .then((ok) => {
                    if (!cancelled) setStatus(ok ? 'ok' : 'fail');
                })
                .catch(() => {
                    if (!cancelled) setStatus('fail');
                });
        }, 400);

        return () => {
            cancelled = true;
            cancelAnimationFrame(rafId);
            clearTimeout(timeoutId);
        };
    }, [svgRef, quietZoneColor, enabled, design, matrix]);

    return status;
}
