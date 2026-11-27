
import React, { useCallback, useState } from 'react';
import { toast } from 'sonner';
import { useDropzone } from 'react-dropzone';
import { Image as ImageIcon } from '@phosphor-icons/react/dist/ssr';
import { cn } from '@/lib/utils';
import { imageFileToSignature, type SignatureImage } from '../lib/signature-image';

export function UploadSignature({ onSave }: { onSave: (image: SignatureImage) => void }) {
    const [removeWhite, setRemoveWhite] = useState(true);

    const onDrop = useCallback(async (acceptedFiles: File[]) => {
        if (acceptedFiles.length === 0) return;
        try {
            const image = await imageFileToSignature(acceptedFiles[0], removeWhite);
            if (image) onSave(image);
            else toast.error('Nothing visible is left in this image. Try turning off white background removal.');
        } catch (cause) {
            console.error(cause);
            toast.error('This image could not be read.');
        }
    }, [onSave, removeWhite]);

    const { getRootProps, getInputProps, isDragActive } = useDropzone({
        onDrop,
        onDropRejected: () => toast.error('Choose a PNG or JPG image.'),
        accept: { 'image/png': ['.png'], 'image/jpeg': ['.jpg', '.jpeg'] },
        multiple: false,
    });

    return (
        <div className="space-y-6">
            <div
                {...getRootProps()}
                className={cn(
                    "relative border-2 border-dashed rounded-2xl p-10 transition-all duration-300 cursor-pointer bg-gray-50",
                    isDragActive
                        ? "border-primary-500 bg-primary-50"
                        : "border-gray-300 hover:border-primary-400 hover:bg-white hover:shadow-sm"
                )}
            >
                <input {...getInputProps()} />
                <div className="flex flex-col items-center justify-center text-center space-y-4">
                    <div className={cn(
                        "w-16 h-16 rounded-xl flex items-center justify-center transition-all",
                        isDragActive ? "bg-primary-100" : "bg-gray-100"
                    )}>
                        <ImageIcon className={cn(
                            "w-8 h-8 transition-colors",
                            isDragActive ? "text-primary-600" : "text-gray-400"
                        )} aria-hidden="true" />
                    </div>
                    <div className="space-y-1">
                        <p className="text-sm font-semibold text-gray-900">
                            {isDragActive ? "Drop your image here" : "Upload your signature"}
                        </p>
                        <p className="text-xs text-gray-500">
                            PNG, JPG or JPEG supported.
                        </p>
                    </div>
                </div>
            </div>

            <label className="flex items-center justify-center gap-2 text-sm text-gray-700">
                <input
                    type="checkbox"
                    checked={removeWhite}
                    onChange={(e) => setRemoveWhite(e.target.checked)}
                    className="h-4 w-4 accent-primary-600"
                />
                Remove white background
            </label>
        </div>
    );
}
