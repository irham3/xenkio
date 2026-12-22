'use client';

import { useCarouselGenerator } from '../hooks/use-carousel-generator';
import { OutputFiles } from '@/components/tools/output-files';
import { Button } from '@/components/ui/button';
import { Label } from '@/components/ui/label';
import { DownloadSimple, SpinnerGap } from '@phosphor-icons/react/dist/ssr';
import { CarouselUploader } from './carousel-uploader';
import { CarouselImageControls } from './carousel-image-controls';
import { CarouselGeneratorForm } from './carousel-generator-form';
import { CarouselPreview } from './carousel-preview';

export function CarouselGenerator() {
    const {
        config,
        selectedImageId,
        setSelectedImageId,
        isExporting,
        handleImagesSelected,
        updateConfig,
        updateImage,
        deleteImage,
        handleLayerChange,
        handleDownload,
        slides,
        clearSlides,
    } = useCarouselGenerator();

    const selectedImage = config.images.find((img) => img.id === selectedImageId);

    return (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 h-[calc(100vh-100px)] min-h-150">
            {/* Left Sidebar: Controls */}
            <aside className="lg:col-span-3 flex flex-col gap-6 overflow-y-auto pr-4 scrollbar-hide bg-muted/30 p-4 rounded-2xl border">
                <div className="space-y-6">
                    <div>
                        <h2 className="text-xl font-semibold tracking-tight text-ink">Configuration</h2>
                    </div>

                    <div className="space-y-2">
                        <Label className="text-xs font-semibold text-gray-600">Images</Label>
                        <CarouselUploader
                            onImagesSelected={handleImagesSelected}
                            hasImages={config.images.length > 0}
                        />
                    </div>

                    {selectedImage ? (
                        <CarouselImageControls
                            image={selectedImage}
                            onChange={(updates) => updateImage(selectedImage.id, updates)}
                            onDelete={() => deleteImage(selectedImage.id)}
                            onLayerChange={handleLayerChange}
                        />
                    ) : (
                        <CarouselGeneratorForm config={config} onChange={updateConfig} />
                    )}

                    <div className="pt-6 border-t border-border/50">
                        <Button
                            size="lg"
                            className="w-full font-semibold shadow-medium transition h-14 text-lg rounded-xl"
                            onClick={handleDownload}
                            disabled={isExporting || config.images.length === 0}
                        >
                            {isExporting ? (
                                <SpinnerGap weight="bold" className="mr-2 h-6 w-6 animate-spin" />
                            ) : (
                                <DownloadSimple className="mr-2 h-6 w-6" weight="bold" />
                            )}
                            Export carousel
                        </Button>
                        <p className="text-[12px] text-center mt-3 text-gray-600 font-medium">
                            Renders the slides, then download each or all as a ZIP
                        </p>
                        <div className="mt-3">
                            <OutputFiles files={slides} zipName="instagram-carousel.zip" onClose={clearSlides} />
                        </div>
                    </div>
                </div>
            </aside>

            {/* Right/Center: Preview */}
            <div className="lg:col-span-9 h-full">
                <CarouselPreview
                    config={config}
                    onChange={updateConfig}
                    selectedImageId={selectedImageId}
                    onSelectImage={setSelectedImageId}
                    onDeleteImage={deleteImage}
                />
            </div>
        </div>
    );
}
