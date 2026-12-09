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
import { EmptyState } from '@/components/shared';
import { Button } from '@/components/ui/button';
import { DownloadSimple, SpinnerGap, Gear, Stack } from '@phosphor-icons/react/dist/ssr';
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

    return (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 lg:h-[calc(100vh-12rem)] lg:min-h-150">
            {/* Left Sidebar: Tools & Settings */}
            <div className="lg:col-span-3 flex flex-col h-120 overflow-hidden lg:h-full">
                <div className="panel flex flex-col h-full overflow-hidden">
                    <Tabs defaultValue="assets" className="flex-1 flex flex-col overflow-hidden">
                        <div className="px-5 pt-5 pb-2">
                            <TabsList className="grid w-full grid-cols-3">
                                <TabsTrigger value="assets" className="px-2">
                                    Assets
                                </TabsTrigger>
                                <TabsTrigger value="layout" className="px-2">
                                    Layout
                                </TabsTrigger>
                                <TabsTrigger value="export" className="px-2">
                                    Export
                                </TabsTrigger>
                            </TabsList>
                        </div>

                        <div className="flex-1 overflow-y-auto p-5 scrollbar-themed">
                            <TabsContent value="assets" className="mt-0 space-y-6 h-full data-[state=inactive]:hidden">
                                <div className="space-y-4">
                                    <div className="flex items-center gap-2 pb-2 border-b border-gray-200">
                                        <h2 className="text-sm font-semibold text-ink">Media library</h2>
                                    </div>

                                    <CarouselUploader onImagesSelected={handleImagesSelected} />

                                    <div className="grid grid-cols-2 gap-3 mt-4">
                                        {config.images.map((img) => (
                                            <button
                                                type="button"
                                                key={img.id}
                                                aria-label={`Select ${img.file.name}`}
                                                aria-pressed={selectedImageId === img.id}
                                                className={`
                                            relative aspect-square rounded-xl overflow-hidden border-2 cursor-pointer transition-colors group
                                            ${
                                                selectedImageId === img.id
                                                    ? 'border-primary ring-2 ring-primary-100'
                                                    : 'border-gray-200 hover:border-primary-200'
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
                                        {config.images.length === 0 && (
                                            <EmptyState className="col-span-2">Uploaded images appear here</EmptyState>
                                        )}
                                    </div>
                                </div>
                            </TabsContent>

                            <TabsContent value="layout" className="mt-0 space-y-6 data-[state=inactive]:hidden">
                                <div className="space-y-4">
                                    <div className="flex items-center gap-2 pb-2 border-b border-gray-200">
                                        <h2 className="text-sm font-semibold text-ink">Canvas settings</h2>
                                    </div>
                                    <CarouselGeneratorForm config={config} onChange={updateConfig} />
                                </div>
                            </TabsContent>

                            <TabsContent value="export" className="mt-0 space-y-6 data-[state=inactive]:hidden">
                                <div className="space-y-4">
                                    <div className="flex items-center gap-2 pb-2 border-b border-gray-200">
                                        <h2 className="text-sm font-semibold text-ink">Export</h2>
                                    </div>

                                    <div>
                                        <p className="mb-4 text-xs text-gray-600">
                                            Renders {config.slideCount} slides, then download each one or all as a ZIP
                                        </p>
                                        <Button
                                            size="lg"
                                            className="w-full"
                                            onClick={handleDownload}
                                            disabled={isExporting || config.images.length === 0}
                                        >
                                            {isExporting ? (
                                                <SpinnerGap weight="bold" className="mr-2 h-5 w-5 animate-spin" />
                                            ) : (
                                                <DownloadSimple className="mr-2 h-5 w-5" weight="bold" />
                                            )}
                                            Export carousel
                                        </Button>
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
            <div className="lg:col-span-9 h-120 flex flex-col lg:h-full">
                <div className="flex-1 min-h-0 rounded-2xl overflow-hidden relative">
                    <CarouselPreview
                        config={config}
                        onChange={updateConfig}
                        selectedImageId={selectedImageId}
                        onSelectImage={setSelectedImageId}
                        onDeleteImage={deleteImage}
                    />

                    {/* Contextual Floating Panel - Only shows when image selected */}
                    {selectedImage && (
                        <div className="panel absolute bottom-2 right-2 w-80 max-w-[calc(100%-1rem)] max-h-[45%] overflow-y-auto z-40 lg:bottom-auto lg:top-14 lg:max-h-[calc(100%-4rem)]">
                            <CarouselImageControls
                                image={selectedImage}
                                onChange={(updates) => updateImage(selectedImage.id, updates)}
                                onDelete={() => deleteImage(selectedImage.id)}
                                onLayerChange={handleLayerChange}
                            />
                        </div>
                    )}
                </div>

                {/* Bottom Status Bar */}
                <div className="mt-3 flex items-center">
                    <div className="flex items-center gap-0.5 text-xs font-medium text-gray-600 bg-surface border border-gray-200 px-3 py-1.5 rounded-full">
                        <span className="flex items-center gap-1.5 px-2">
                            <Gear className="w-3.5 h-3.5 text-gray-500" weight="bold" />
                            <span>{config.size}</span>
                        </span>
                        <span className="w-px h-3 bg-gray-200 mx-1" />
                        <span className="flex items-center gap-1.5 px-2">
                            <Stack className="w-3.5 h-3.5 text-gray-500" weight="bold" />
                            <span>{config.slideCount} slides</span>
                        </span>
                    </div>
                </div>
            </div>
        </div>
    );
}
