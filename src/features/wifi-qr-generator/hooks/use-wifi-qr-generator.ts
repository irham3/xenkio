import { useState, useCallback } from 'react';
import { toast } from 'sonner';
import { WifiQRConfig, WifiConfig } from '../types';
import { DEFAULT_WIFI_QR_CONFIG } from '../constants';
import { downloadSvgElement } from '@/features/qr-generator/lib/qr-export';

export function useWifiQrGenerator() {
    const [config, setConfig] = useState<WifiQRConfig>(DEFAULT_WIFI_QR_CONFIG);

    const updateWifi = useCallback((updates: Partial<WifiConfig>) => {
        setConfig((prev) => ({
            ...prev,
            wifi: { ...prev.wifi, ...updates },
        }));
    }, []);

    const updateConfig = useCallback((updates: Partial<WifiQRConfig>) => {
        setConfig((prev) => ({ ...prev, ...updates }));
    }, []);

    const downloadQr = useCallback(async (format: 'png' | 'svg', elementId: string) => {
        const svg = document.getElementById(elementId);
        if (!(svg instanceof SVGSVGElement)) {
            toast.error('QR code is not ready yet');
            return;
        }
        try {
            await downloadSvgElement(svg, format, 'wifi-qr');
        } catch (err) {
            console.error('Download failed:', err);
            toast.error('Failed to download QR code');
        }
    }, []);

    return {
        config,
        updateWifi,
        updateConfig,
        downloadQr,
    };
}
