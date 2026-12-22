'use client';

import { useWifiQrGenerator } from '@/features/wifi-qr-generator/hooks/use-wifi-qr-generator';
import { WifiForm } from '@/features/wifi-qr-generator/components/wifi-form';
import { WifiQrPreview } from '@/features/wifi-qr-generator/components/wifi-qr-preview';
import { WifiQrCustomizer } from '@/features/wifi-qr-generator/components/wifi-qr-customizer';

export function WifiQrCodeClient() {
    const { config, updateWifi, updateConfig, downloadQr } = useWifiQrGenerator();

    return (
        <div className="grid grid-cols-[minmax(0,1fr)] gap-x-12 gap-y-8 min-[54rem]:grid-cols-[minmax(0,1fr)_minmax(0,26rem)]">
            <div className="min-w-0 space-y-8">
                <WifiForm wifi={config.wifi} onChange={updateWifi} />
                <WifiQrCustomizer config={config} onChange={updateConfig} />
            </div>
            <div className="min-w-0">
                <div className="min-[54rem]:sticky min-[54rem]:top-24">
                    <WifiQrPreview config={config} onDownload={downloadQr} />
                </div>
            </div>
        </div>
    );
}
