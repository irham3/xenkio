'use client';

import { useState } from 'react';
import { useImageResizer } from '@/features/image-resizer/hooks/use-image-resizer';
import { ImageEditor } from '@/features/image-resizer/components/image-editor';
import { ResizeControls } from '@/features/image-resizer/components/resize-controls';
import { Button } from '@/components/ui/button';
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
        clear
    } = useImageResizer();

    const [isCropping, setIsCropping] = useState(false);

    const handleClear = () => {
        setIsCropping(false);
        clear();
    };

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

    return (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            {/* Left Column: Editor */}
            <div className="min-w-0 lg:col-span-2">
                <div className="panel p-4 sm:p-6">
                    <h2 className="text-lg font-semibold text-ink mb-4">Editor</h2>
                    <ImageEditor
                        imageState={imageState}
                        crop={crop}
                        setCrop={setCrop}
                        setCompletedCrop={setCompletedCrop}
                        onFileSelect={handleFileSelect}
                        onClear={handleClear}
                        imgRef={imgRef}
                        isCropping={isCropping}
                        setIsCropping={setIsCropping}
                        previewUrl={previewUrl}
                    />
                </div>
            </div>

            {/* Right Column: Controls */}
            <div className="space-y-6">
                <div className="panel p-5 sm:p-6 lg:sticky lg:top-24">
                    <h2 className="text-lg font-semibold text-ink mb-4">Settings</h2>

                    {imageState.src ? (
                        <>
                            <ResizeControls
                                config={config}
                                onChange={updateConfig}
                                onReset={reset}
                                baseWidth={completedCrop ? completedCrop.width : imageState.originalWidth}
                                disabled={isCropping}
                            />

                            <div className="pt-6 mt-6 border-t border-gray-200">
                                <Button
                                    className="w-full text-base"
                                    onClick={handleDownload}
                                    disabled={isCropping}
                                >
                                    <DownloadSimple className="w-5 h-5 mr-2"  weight="duotone"/>
                                    Download Image
                                </Button>
                                {isCropping && (
                                    <p className="text-sm text-center text-accent-700 mt-2 bg-accent-50 py-1 px-2 rounded-xl">
                                        Finish cropping to download
                                    </p>
                                )}
                            </div>
                        </>
                    ) : (
                        <div className="text-center py-12 text-gray-600">
                            <p>Upload an image to unlock controls</p>
                        </div>
                    )}
                </div>

                {/* Instructions or Info */}
                <div className="border-t border-dashed border-gray-300 pt-4">
                    <h2 className="font-semibold text-ink mb-1">Pro tip</h2>
                    <p className="text-sm text-gray-600 leading-relaxed">
                        Use the crop tool to focus on the most important part of your image before resizing.
                    </p>
                </div>
            </div>
        </div>
    );
}
