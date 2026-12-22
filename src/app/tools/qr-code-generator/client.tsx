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
        <div className="grid grid-cols-[minmax(0,1fr)] gap-x-12 gap-y-8 min-[54rem]:grid-cols-[minmax(0,1fr)_minmax(0,26rem)]">
            <div className="min-w-0 min-[54rem]:order-last">
                <div className="min-[54rem]:sticky min-[54rem]:top-24">
                    <QrPreview config={config} onDownload={downloadQr} />
                </div>
            </div>
            <div className="min-w-0 space-y-8">
                <QrGeneratorForm config={config} onChange={updateConfig} />
                <QrCustomizer config={config} onChange={updateConfig} />
                <section className="space-y-3 border-t border-dashed border-gray-300 pt-5">
                    <h2 className="text-lg font-semibold text-ink">Logo (optional)</h2>
                    <QrLogoUploader config={config} onChange={updateConfig} />
                </section>
            </div>
        </div>
    );
}
