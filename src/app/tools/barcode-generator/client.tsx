'use client';

import { useBarcodeGenerator } from '@/features/barcode-generator/hooks/use-barcode-generator';
import { BarcodeForm } from '@/features/barcode-generator/components/barcode-form';
import { BarcodeCustomizer } from '@/features/barcode-generator/components/barcode-customizer';
import { BarcodePreview } from '@/features/barcode-generator/components/barcode-preview';

export function BarcodeGeneratorClient() {
    const { config, updateConfig } = useBarcodeGenerator();

    return (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            {/* Controls Column */}
            <div className="min-w-0 space-y-6 lg:col-span-7">
                {/* Content Section */}
                <div className="panel p-5 sm:p-6">
                    <h2 className="text-lg font-semibold mb-6 flex items-center gap-2">
                        <span className="flex items-center justify-center w-6 h-6 rounded-full bg-solid text-white text-sm">
                            1
                        </span>
                        Content
                    </h2>
                    <BarcodeForm config={config} onChange={updateConfig} />
                </div>

                {/* Customization Section */}
                <div className="panel p-5 sm:p-6">
                    <h2 className="text-lg font-semibold mb-6 flex items-center gap-2">
                        <span className="flex items-center justify-center w-6 h-6 rounded-full bg-solid text-white text-sm">
                            2
                        </span>
                        Customization
                    </h2>
                    <BarcodeCustomizer config={config} onChange={updateConfig} />
                </div>
            </div>

            {/* Preview Column (Sticky) */}
            <div className="min-w-0 lg:col-span-5">
                <div className="lg:sticky lg:top-24">
                    <div className="panel p-5 sm:p-6">
                        <h2 className="text-lg font-semibold mb-6">Preview</h2>
                        <BarcodePreview config={config} />
                    </div>
                </div>
            </div>
        </div>
    );
}
