'use client';

import { useState } from 'react';
import { useImageResizer } from '@/features/image-resizer/hooks/use-image-resizer';
import { ImageEditor } from '@/features/image-resizer/components/image-editor';
import { ResizeControls } from '@/features/image-resizer/components/resize-controls';
import { DownloadSimple } from '@phosphor-icons/react/dist/ssr';
import { toast } from 'sonner';

export default function ImageResizerClient() {
    const {
        imageState,
        config,
        updateConfig,
        handleFileSelect,
        imgRef,
        crop,
        setCrop,
        completedCrop,
        setCompletedCrop,
        generateFinalImage,
        previewUrl,
        reset,
    } = useImageResizer();

    const [isCropping, setIsCropping] = useState(false);

    const handleDownload = async () => {
        try {
            const blob = await generateFinalImage();
            if (!blob) throw new Error('Empty canvas');
            const baseName = imageState.file?.name.replace(/\.[^/.]+$/, '') || 'image';
            const ext = config.format === 'jpeg' ? 'jpg' : config.format;
            const url = URL.createObjectURL(blob);
            const a = document.createElement('a');
            a.href = url;
            a.download = `${baseName}-${config.width}x${config.height}.${ext}`;
            document.body.appendChild(a);
            a.click();
            document.body.removeChild(a);
            URL.revokeObjectURL(url);
        } catch (e) {
            console.error(e);
            toast.error('Could not create the resized image');
        }
    };

    const editor = (
        <ImageEditor
            imageState={imageState}
            crop={crop}
            setCrop={setCrop}
            setCompletedCrop={setCompletedCrop}
            onFileSelect={(file) => {
                setIsCropping(false);
                handleFileSelect(file);
            }}
            imgRef={imgRef}
            isCropping={isCropping}
            setIsCropping={setIsCropping}
            previewUrl={previewUrl}
        />
    );

    if (!imageState.src) return editor;

    return (
        <div className="grid items-start gap-x-10 gap-y-8 min-[60rem]:grid-cols-[minmax(0,1fr)_19rem]">
            <div className="min-w-0">{editor}</div>

            <div className="min-w-0 space-y-6">
                <h2 className="text-xl font-semibold text-ink">Settings</h2>

                <ResizeControls
                    config={config}
                    onChange={updateConfig}
                    onReset={reset}
                    baseWidth={completedCrop ? completedCrop.width : imageState.originalWidth}
                    disabled={isCropping}
                />

                <div className="space-y-2">
                    <button type="button" className="btn-primary" onClick={handleDownload} disabled={isCropping}>
                        <DownloadSimple className="size-4" weight="bold" />
                        Download image
                    </button>
                    {isCropping && <p className="text-gray-600">Finish cropping to download</p>}
                </div>
            </div>
        </div>
    );
}
