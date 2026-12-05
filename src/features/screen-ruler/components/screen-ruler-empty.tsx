'use client';

import { Camera, Ruler, UploadSimple } from '@phosphor-icons/react/dist/ssr';
import { Button } from '@/components/ui/button';

export function EmptyState({
    onCapture,
    onUploadClick,
    isCapturing,
}: {
    onCapture: () => void;
    onUploadClick: () => void;
    isCapturing: boolean;
}) {
    return (
        <div className="border border-gray-200 rounded-xl bg-white overflow-hidden">
            <div className="p-8 md:p-12 flex flex-col items-center text-center">
                <Ruler className="mb-4 h-8 w-8 text-primary" weight="duotone" />
                <h2 className="text-lg font-semibold text-ink mb-1">
                    Measure a screen object
                </h2>
                <p className="text-sm text-gray-600 mb-8 max-w-md">
                    Any image file, or paste with Ctrl+V or Command+V
                </p>

                <div className="flex flex-col sm:flex-row gap-3 w-full max-w-md">
                    <Button
                        type="button"
                        onClick={onCapture}
                        disabled={isCapturing}
                        className="flex-1 gap-2"
                    >
                        <Camera className="w-4 h-4" weight="duotone" />
                        {isCapturing ? 'Capturing...' : 'Capture screen'}
                    </Button>
                    <Button
                        type="button"
                        variant="outline"
                        onClick={onUploadClick}
                        className="flex-1 gap-2"
                    >
                        <UploadSimple className="w-4 h-4" weight="duotone" />
                        Upload image
                    </Button>
                </div>
            </div>
        </div>
    );
}
