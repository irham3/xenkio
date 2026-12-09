'use client';

import { useState } from 'react';
import { useImageResizer } from '@/features/image-resizer/hooks/use-image-resizer';
import { ImageEditor } from '@/features/image-resizer/components/image-editor';
import { ResizeControls } from '@/features/image-resizer/components/resize-controls';
import { Button } from '@/components/ui/button';
import { DownloadSimple } from '@phosphor-icons/react/dist/ssr';
import { toast } from 'sonner';
import { EmptyState } from '@/components/shared';
import { StepHeading } from '@/components/tools/step-heading';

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
        clear,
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
            <div className="min-w-0 lg:col-span-2 lg:sticky lg:top-24 lg:self-start lg:max-h-[calc(100vh-7rem)] lg:overflow-y-auto">
                <div className="panel p-4 sm:p-6">
                    <StepHeading step={1} className="mb-4">
                        Editor
                    </StepHeading>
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
                <div className="panel p-5 sm:p-6">
                    <StepHeading step={2} className="mb-4">
                        Settings
                    </StepHeading>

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
                                <Button className="w-full text-base" onClick={handleDownload} disabled={isCropping}>
                                    <DownloadSimple className="w-5 h-5 mr-2" weight="bold" />
                                    Download image
                                </Button>
                                {isCropping && (
                                    <p className="text-sm text-center text-gray-600 mt-2">
                                        Finish cropping to download
                                    </p>
                                )}
                            </div>
                        </>
                    ) : (
                        <EmptyState>Upload an image to set its size</EmptyState>
                    )}
                </div>
            </div>
        </div>
    );
}
