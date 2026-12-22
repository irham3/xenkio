import React, { useCallback, useState } from 'react';
import { toast } from 'sonner';
import { useDropzone } from '@/lib/file-drop';
import { AddFiles } from '@/components/tools/start-sheet';
import { imageFileToSignature, type SignatureImage } from '../lib/signature-image';

export function UploadSignature({ onSave }: { onSave: (image: SignatureImage) => void }) {
    const [removeWhite, setRemoveWhite] = useState(true);

    const onDrop = useCallback(
        async (acceptedFiles: File[]) => {
            if (acceptedFiles.length === 0) return;
            try {
                const image = await imageFileToSignature(acceptedFiles[0], removeWhite);
                if (image) onSave(image);
                else toast.error('Nothing visible is left in this image. Try turning off white background removal.');
            } catch (cause) {
                console.error(cause);
                toast.error('This image could not be read.');
            }
        },
        [onSave, removeWhite],
    );

    const dropzone = useDropzone({
        onDrop,
        onDropRejected: () => toast.error('Choose a PNG or JPG image.'),
        accept: { 'image/png': ['.png'], 'image/jpeg': ['.jpg', '.jpeg'] },
        multiple: false,
    });

    return (
        <div className="space-y-6">
            <div className="flex flex-col items-center gap-1">
                <AddFiles dropzone={dropzone} label="Choose a signature image" />
                <p className="text-xs text-gray-600">PNG or JPG</p>
            </div>

            <label className="flex min-h-11 items-center justify-center gap-2 text-sm text-gray-600">
                <input
                    type="checkbox"
                    checked={removeWhite}
                    onChange={(e) => setRemoveWhite(e.target.checked)}
                    className="h-4 w-4 accent-primary"
                />
                Remove white background
            </label>
        </div>
    );
}
