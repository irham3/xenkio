'use client';

import { useQrGenerator } from '@/features/qr-generator/hooks/use-qr-generator';
import { QrGeneratorForm } from '@/features/qr-generator/components/qr-generator-form';
import { QrCustomizer } from '@/features/qr-generator/components/qr-customizer';
import { QrPreview } from '@/features/qr-generator/components/qr-preview';
import { QrLogoUploader } from '@/features/qr-generator/components/qr-logo-uploader';

export function QrGeneratorClient() {
    // Hook for QR Generator logic
    const { config, updateConfig, downloadQr } = useQrGenerator();

    return (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            {/* Controls Column */}
            <div className="min-w-0 space-y-6 lg:col-span-7">
                <div className="panel p-5 sm:p-6">
                    <h2 className="text-lg font-semibold mb-6 flex items-center gap-2">
                        <span className="flex items-center justify-center w-6 h-6 rounded-full bg-solid text-white text-sm">
                            1
                        </span>
                        Content
                    </h2>
                    <QrGeneratorForm config={config} onChange={updateConfig} />
                </div>

                <div className="panel p-5 sm:p-6">
                    <h2 className="text-lg font-semibold mb-6 flex items-center gap-2">
                        <span className="flex items-center justify-center w-6 h-6 rounded-full bg-solid text-white text-sm">
                            2
                        </span>
                        Customization
                    </h2>
                    <QrCustomizer config={config} onChange={updateConfig} />
                </div>

                <div className="panel p-5 sm:p-6">
                    <h2 className="text-lg font-semibold mb-6 flex items-center gap-2">
                        <span className="flex items-center justify-center w-6 h-6 rounded-full bg-solid text-white text-sm">
                            3
                        </span>
                        Logo (optional)
                    </h2>
                    <QrLogoUploader config={config} onChange={updateConfig} />
                </div>
            </div>

            {/* Preview Column (Sticky) */}
            <div className="min-w-0 lg:col-span-5">
                <div className="lg:sticky lg:top-24">
                    <div className="panel p-5 sm:p-6">
                        <h2 className="text-lg font-semibold mb-6">Preview</h2>
                        <QrPreview config={config} onDownload={downloadQr} />
                    </div>
                </div>
            </div>
        </div>
    );
}
