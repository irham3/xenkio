'use client';

import { useImageToBase64 } from '../hooks/use-image-to-base64';
import { ImageUploader } from './image-uploader';
import { Base64Result } from './base64-result';
import { WarningCircle } from '@phosphor-icons/react/dist/ssr';

export function ImageToBase64() {
    const { result, isProcessing, error, convertImage } = useImageToBase64();

    return (
        <div className="w-full space-y-8">
            {error && (
                <div role="alert" className="flex items-center gap-3 bg-error-50 p-3 text-error-600">
                    <WarningCircle className="w-5 h-5 shrink-0" weight="bold" />
                    <p className="font-medium">{error}</p>
                </div>
            )}

            {!result ? (
                <ImageUploader onUpload={convertImage} isProcessing={isProcessing} />
            ) : (
                <Base64Result
                    key={result.previewUrl}
                    result={result}
                    another={<ImageUploader onUpload={convertImage} isProcessing={isProcessing} loaded />}
                />
            )}
        </div>
    );
}
