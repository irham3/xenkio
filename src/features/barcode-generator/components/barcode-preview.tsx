'use client';

import { useEffect, useRef, useState } from 'react';
import JsBarcode from 'jsbarcode';
import { BarcodeConfig } from '../types';
import { toast } from 'sonner';
import { ErrorSlip } from '@/components/tools/spread';
import { getBarcodeError, normalizeBarcodeValue, toJsBarcodeOptions } from '../lib/barcode-validation';

function triggerDownload(href: string, fileName: string) {
    const a = document.createElement('a');
    a.href = href;
    a.download = fileName;
    document.body.appendChild(a);
    a.click();
    a.remove();
}

interface BarcodePreviewProps {
    config: BarcodeConfig;
}

function safeFileName(value: string): string {
    return value.replace(/[^a-zA-Z0-9-_]+/g, '_').slice(0, 40) || 'barcode';
}

export function BarcodePreview({ config }: BarcodePreviewProps) {
    const svgRef = useRef<SVGSVGElement>(null);
    const [renderError, setRenderError] = useState<string | null>(null);

    const value = normalizeBarcodeValue(config.format, config.value);
    const inputError = getBarcodeError(config.format, value);
    const error = inputError ?? renderError;

    useEffect(() => {
        const svg = svgRef.current;
        if (!svg) return;
        svg.replaceChildren();

        let failure: string | null = null;
        if (!inputError) {
            try {
                JsBarcode(svg, value, {
                    ...toJsBarcodeOptions(config),
                    valid: (valid) => {
                        if (!valid) failure = `Invalid value for ${config.format}.`;
                    },
                });
            } catch (err) {
                failure = err instanceof Error ? err.message : 'Invalid value for this format';
            }
        }
        // Deferred so the effect does not set state synchronously.
        const rafId = requestAnimationFrame(() => setRenderError(failure));
        return () => cancelAnimationFrame(rafId);
    }, [config, value, inputError]);

    const downloadPng = () => {
        try {
            const canvas = document.createElement('canvas');
            JsBarcode(canvas, value, toJsBarcodeOptions(config));
            canvas.toBlob((blob) => {
                if (!blob) {
                    toast.error('Failed to generate PNG.');
                    return;
                }
                const url = URL.createObjectURL(blob);
                triggerDownload(url, `barcode-${safeFileName(value)}.png`);
                setTimeout(() => URL.revokeObjectURL(url), 1000);
            }, 'image/png');
        } catch {
            toast.error('Failed to generate PNG. Please check input value.');
        }
    };

    const downloadSvg = () => {
        if (!svgRef.current) return;

        try {
            const svgData = new XMLSerializer().serializeToString(svgRef.current);
            const url = URL.createObjectURL(new Blob([svgData], { type: 'image/svg+xml;charset=utf-8' }));
            triggerDownload(url, `barcode-${safeFileName(value)}.svg`);
            setTimeout(() => URL.revokeObjectURL(url), 1000);
        } catch {
            toast.error('Failed to download SVG.');
        }
    };

    return (
        <div className="flex flex-col items-center gap-5">
            {/* The barcode on a label with a hole to hang it by. */}
            <div className="paper-grid flex w-full justify-center px-2 py-10">
                <div className="theme-fixed w-full max-w-md -rotate-1 rounded-xl bg-white px-4 pt-4 pb-8 text-[#0a1a2a] shadow-[0_12px_24px_var(--color-shade)]">
                    <span
                        aria-hidden="true"
                        className="mx-auto mb-6 block size-4 rounded-full bg-[#d8d2c0] shadow-inner"
                    />
                    <div className="flex min-h-40 items-center justify-center overflow-hidden">
                        <svg
                            ref={svgRef}
                            className={error ? 'hidden' : 'h-auto max-w-full'}
                            role="img"
                            aria-label={`${config.format} barcode for ${value}`}
                        />
                        {error && <p className="text-center text-gray-600">The barcode appears here</p>}
                    </div>
                </div>
            </div>

            {error && <ErrorSlip>{error}</ErrorSlip>}

            <div className="flex flex-wrap items-center justify-center gap-x-5 gap-y-2">
                <button type="button" className="btn-primary" onClick={downloadPng} disabled={!!error}>
                    Download PNG
                </button>
                <button
                    type="button"
                    className="link-action disabled:opacity-45"
                    onClick={downloadSvg}
                    disabled={!!error}
                >
                    Download SVG
                </button>
            </div>
        </div>
    );
}
