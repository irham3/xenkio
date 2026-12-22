'use client';

import { useBarcodeGenerator } from '@/features/barcode-generator/hooks/use-barcode-generator';
import { BarcodeForm } from '@/features/barcode-generator/components/barcode-form';
import { BarcodeCustomizer } from '@/features/barcode-generator/components/barcode-customizer';
import { BarcodePreview } from '@/features/barcode-generator/components/barcode-preview';

export function BarcodeGeneratorClient() {
    const { config, updateConfig } = useBarcodeGenerator();

    return (
        <div className="grid grid-cols-[minmax(0,1fr)] gap-x-12 gap-y-8 min-[54rem]:grid-cols-[minmax(0,1fr)_minmax(0,1.2fr)]">
            <div className="min-w-0 min-[54rem]:order-last">
                <div className="min-[54rem]:sticky min-[54rem]:top-24">
                    <BarcodePreview config={config} />
                </div>
            </div>
            <div className="min-w-0 space-y-8">
                <BarcodeForm config={config} onChange={updateConfig} />
                <BarcodeCustomizer config={config} onChange={updateConfig} />
            </div>
        </div>
    );
}
