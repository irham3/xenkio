import { useState, useCallback } from 'react';
import { toast } from 'sonner';
import { QRConfig } from '../types';
import { DEFAULT_QR_CONFIG } from '../constants';
import { downloadSvgElement } from '../lib/qr-export';

export function useQrGenerator() {
    const [config, setConfig] = useState<QRConfig>(DEFAULT_QR_CONFIG);

    const updateConfig = useCallback((updates: Partial<QRConfig>) => {
        setConfig((prev) => ({ ...prev, ...updates }));
    }, []);

    const downloadQr = useCallback(async (format: 'png' | 'svg', elementId: string) => {
        const svg = document.getElementById(elementId);
        if (!(svg instanceof SVGSVGElement)) {
            toast.error('QR code is not ready yet');
            return;
        }
        try {
            await downloadSvgElement(svg, format, 'qrcode');
        } catch (err) {
            console.error('Download failed:', err);
            toast.error('Failed to download QR code');
        }
    }, []);

    return {
        config,
        updateConfig,
        downloadQr,
    };
}
