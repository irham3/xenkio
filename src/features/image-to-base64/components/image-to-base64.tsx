'use client';

import { useImageToBase64 } from '../hooks/use-image-to-base64';
import { ImageUploader } from './image-uploader';
import { Base64Result } from './base64-result';
import { WarningCircle } from '@phosphor-icons/react/dist/ssr';

export function ImageToBase64() {
    const { result, isProcessing, error, convertImage, clear } = useImageToBase64();

    return (
        <div className="w-full space-y-8">
            {error && (
                <div className="max-w-3xl mx-auto p-4 bg-error-50 border border-red-200 rounded-2xl flex items-center gap-3 text-error-600">
                    <WarningCircle className="w-5 h-5 shrink-0" weight="duotone" />
                    <p className="text-sm font-medium">{error}</p>
                </div>
            )}

            {!result ? (
                <ImageUploader onUpload={convertImage} isProcessing={isProcessing} />
            ) : (
                <Base64Result result={result} onClear={clear} />
            )}
        </div>
    );
}
