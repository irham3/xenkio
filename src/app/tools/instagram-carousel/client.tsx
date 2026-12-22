'use client';

import { OutputFiles } from '@/components/tools/output-files';
import {
    useCarouselGenerator,
    CarouselUploader,
    CarouselGeneratorForm,
    CarouselImageControls,
    CarouselPreview,
} from '@/features/carousel-generator';
import NextImage from 'next/image';
import { DownloadSimple, SpinnerGap } from '@phosphor-icons/react/dist/ssr';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';

export function InstagramCarouselClient() {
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

    if (config.images.length === 0) {
        return <CarouselUploader onImagesSelected={handleImagesSelected} hasImages={false} />;
    }

    return (
        <div className="grid grid-cols-1 gap-x-8 gap-y-6 min-[54rem]:h-[calc(100vh-12rem)] min-[54rem]:min-h-150 min-[54rem]:grid-cols-[19rem_minmax(0,1fr)]">
            {/* Left Sidebar: Tools & Settings */}
            <div className="order-2 flex min-w-0 flex-col min-[54rem]:order-1 min-[54rem]:h-full min-[54rem]:overflow-hidden">
                <div className="flex h-full flex-col min-[54rem]:overflow-hidden">
                    <Tabs defaultValue="assets" className="flex-1 flex flex-col overflow-hidden">
                        <div>
                            <TabsList>
                                <TabsTrigger value="assets">Assets</TabsTrigger>
                                <TabsTrigger value="layout">Layout</TabsTrigger>
                                <TabsTrigger value="export">Export</TabsTrigger>
                            </TabsList>
                        </div>

                        <div className="flex-1 overflow-y-auto pt-4 pr-2 scrollbar-themed">
                            <TabsContent value="assets" className="mt-0 space-y-6 h-full data-[state=inactive]:hidden">
                                <div className="space-y-4">
                                    <h2 className="text-lg font-semibold text-ink">Media library</h2>

                                    <CarouselUploader onImagesSelected={handleImagesSelected} hasImages />

                                    <div className="grid grid-cols-2 gap-3 mt-4">
                                        {config.images.map((img) => (
                                            <button
                                                type="button"
                                                key={img.id}
                                                aria-label={`Select ${img.file.name}`}
                                                aria-pressed={selectedImageId === img.id}
                                                className={`
                                            relative aspect-square cursor-pointer overflow-hidden border-4 transition-colors group
                                            ${
                                                selectedImageId === img.id
                                                    ? 'border-primary'
                                                    : 'border-transparent hover:border-primary-200'
                                            }
                                        `}
                                                onClick={() => setSelectedImageId(img.id)}
                                            >
                                                <div
                                                    className={`absolute inset-0 bg-solid-hover/10 opacity-0 group-hover:opacity-100 transition-opacity ${selectedImageId === img.id ? 'opacity-0' : ''}`}
                                                />
                                                <NextImage
                                                    src={img.url}
                                                    alt=""
                                                    fill
                                                    className="object-cover"
                                                    unoptimized
                                                />
                                            </button>
                                        ))}
                                    </div>
                                </div>
                            </TabsContent>

                            <TabsContent value="layout" className="mt-0 space-y-6 data-[state=inactive]:hidden">
                                <div className="space-y-4">
                                    <h2 className="text-lg font-semibold text-ink">Canvas settings</h2>
                                    <CarouselGeneratorForm config={config} onChange={updateConfig} />
                                </div>
                            </TabsContent>

                            <TabsContent value="export" className="mt-0 space-y-6 data-[state=inactive]:hidden">
                                <div className="space-y-4">
                                    <h2 className="text-lg font-semibold text-ink">Export</h2>

                                    <div>
                                        <p className="mb-4 text-gray-600">
                                            Renders {config.slideCount} slides, then download each one or all as a ZIP
                                        </p>
                                        <button
                                            type="button"
                                            className="btn-primary"
                                            onClick={handleDownload}
                                            disabled={isExporting}
                                        >
                                            {isExporting ? (
                                                <SpinnerGap weight="bold" className="size-4 animate-spin" />
                                            ) : (
                                                <DownloadSimple className="size-4" weight="bold" />
                                            )}
                                            Export carousel
                                        </button>
                                    </div>
                                    <div className="pt-2">
                                        <OutputFiles
                                            files={slides}
                                            zipName="instagram-carousel.zip"
                                            onClose={clearSlides}
                                        />
                                    </div>
                                </div>
                            </TabsContent>
                        </div>
                    </Tabs>
                </div>
            </div>

            {/* Main Canvas Area */}
            <div className="order-1 flex h-120 min-w-0 flex-col min-[54rem]:order-2 min-[54rem]:h-full">
                <div className="relative min-h-0 flex-1 overflow-hidden">
                    <CarouselPreview
                        config={config}
                        onChange={updateConfig}
                        selectedImageId={selectedImageId}
                        onSelectImage={setSelectedImageId}
                        onDeleteImage={deleteImage}
                    />

                    {/* Contextual Floating Panel - Only shows when image selected */}
                    {selectedImage && (
                        <div className="panel absolute bottom-2 right-2 w-80 max-w-[calc(100%-1rem)] max-h-[45%] overflow-y-auto z-40 min-[54rem]:bottom-auto min-[54rem]:top-14 min-[54rem]:max-h-[calc(100%-4rem)]">
                            <CarouselImageControls
                                image={selectedImage}
                                onChange={(updates) => updateImage(selectedImage.id, updates)}
                                onDelete={() => deleteImage(selectedImage.id)}
                                onLayerChange={handleLayerChange}
                            />
                        </div>
                    )}
                </div>

                <p className="mt-3 text-gray-600">
                    {config.size}, {config.slideCount} slide{config.slideCount === 1 ? '' : 's'}
                </p>
            </div>
        </div>
    );
}
