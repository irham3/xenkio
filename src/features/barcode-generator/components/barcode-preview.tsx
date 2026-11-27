'use client';

import { useEffect, useRef, useState } from 'react';
import JsBarcode from 'jsbarcode';
import { BarcodeConfig } from '../types';
import { Button } from '@/components/ui/button';
import { DownloadSimple, FileCode, WarningCircle } from '@phosphor-icons/react/dist/ssr';
import { toast } from 'sonner';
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
        <div className="flex flex-col items-center space-y-6">
            {/* Visual Preview Area */}
            <div className="w-full flex items-center justify-center bg-gray-50 border border-gray-200 rounded-xl p-8 min-h-75 overflow-hidden relative">
                {error && (
                    <div role="alert" className="absolute inset-0 z-10 flex flex-col items-center justify-center bg-gray-50/95 text-red-500 p-4 text-center">
                        <WarningCircle className="w-8 h-8 mb-2"  weight="duotone"/>
                        <p className="font-medium text-lg">Invalid Data</p>
                        <p className="text-sm">{error}</p>
                        <p className="text-xs text-gray-400 mt-2 max-w-xs">
                            Please check the input value according to the {config.format} format.
                        </p>
                    </div>
                )}
                <svg ref={svgRef} className="max-w-full h-auto shadow-sm" role="img" aria-label={`${config.format} barcode for ${value}`} />
            </div>

            {/* Action Buttons */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 w-full">
                <Button
                    variant="outline"
                    className="w-full h-12 gap-2"
                    onClick={downloadSvg}
                    disabled={!!error}
                >
                    <FileCode className="w-4 h-4"  weight="duotone"/>
                    Download SVG
                </Button>
                <Button
                    className="w-full h-12 gap-2 bg-primary-600 hover:bg-primary-700"
                    onClick={downloadPng}
                    disabled={!!error}
                >
                    <DownloadSimple className="w-4 h-4"  weight="duotone"/>
                    Download PNG
                </Button>
            </div>

            <p className="text-xs text-gray-500 text-center px-4">
                Looking for custom formats? Try changing the &quot;Format&quot; option in the configuration panel.
            </p>
        </div>
    );
}
