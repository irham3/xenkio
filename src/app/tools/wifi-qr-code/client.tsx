'use client';

import { useWifiQrGenerator } from '@/features/wifi-qr-generator/hooks/use-wifi-qr-generator';
import { WifiForm } from '@/features/wifi-qr-generator/components/wifi-form';
import { WifiQrPreview } from '@/features/wifi-qr-generator/components/wifi-qr-preview';
import { WifiQrCustomizer } from '@/features/wifi-qr-generator/components/wifi-qr-customizer';

export function WifiQrCodeClient() {
    const { config, updateWifi, updateConfig, downloadQr } = useWifiQrGenerator();

    return (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            {/* Controls Column */}
            <div className="min-w-0 space-y-6 lg:col-span-7">
                <div className="panel p-5 sm:p-6">
                    <h2 className="text-lg font-semibold mb-6 flex items-center gap-2">
                        <span className="flex items-center justify-center w-6 h-6 rounded-full bg-solid text-white text-sm">
                            1
                        </span>
                        WiFi details
                    </h2>
                    <WifiForm wifi={config.wifi} onChange={updateWifi} />
                </div>

                <div className="panel p-5 sm:p-6">
                    <h2 className="text-lg font-semibold mb-6 flex items-center gap-2">
                        <span className="flex items-center justify-center w-6 h-6 rounded-full bg-solid text-white text-sm">
                            2
                        </span>
                        Customization
                    </h2>
                    <WifiQrCustomizer config={config} onChange={updateConfig} />
                </div>
            </div>

            {/* Preview Column (Sticky) */}
            <div className="min-w-0 lg:col-span-5">
                <div className="lg:sticky lg:top-24">
                    <div className="panel p-5 sm:p-6">
                        <h2 className="text-lg font-semibold mb-6">Preview</h2>
                        <WifiQrPreview config={config} onDownload={downloadQr} />
                    </div>
                </div>
            </div>
        </div>
    );
}
