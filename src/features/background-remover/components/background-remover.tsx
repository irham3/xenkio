'use client';

import Link from 'next/link';

import Image from 'next/image';
import { useState, useCallback, useEffect, useRef } from 'react';
import { useDropzone, type FileRejection } from '@/lib/file-drop';
import { toast } from 'sonner';
import { DriveLinkImport } from '@/components/shared';
import { AnimatePresence, motion } from 'motion/react';
import {
    UploadSimple,
    X,
    DownloadSimple,
    Stack,
    CheckCircle,
    Pencil,
    Trash,
    Plus,
} from '@phosphor-icons/react/dist/ssr';
import { DownloadRows } from '@/components/tools/download-rows';
import { Button } from '@/components/ui/button';
import { useDownloaded } from '@/lib/downloads/use-downloads';
import { EmptyState } from '@/components/shared';
import { cn } from '@/lib/utils';
import { useBackgroundRemover } from '../hooks/use-background-remover';
import { BG_MODELS, BG_MODEL_IDS } from '../constants';
import { CompareView } from '@/components/tools/compare-view';
import { BackgroundEditor } from './background-editor';

export function BackgroundRemover() {
    const {
        images,
        modelStatus,
        initModel,
        selectModel,
        addImages,
        processImage,
        cancelImage,
        removeImage,
        downloadResult,
        updateImageResult,
        reset,
    } = useBackgroundRemover();

    const [activeImageId, setActiveImageId] = useState<string | null>(null);
    const [editingImageId, setEditingImageId] = useState<string | null>(null);
    const pendingIdRef = useRef<string | null>(null);

    const onDrop = useCallback(
        (acceptedFiles: File[]) => {
            if (acceptedFiles.length > 0) {
                addImages(acceptedFiles);
            }
        },
        [addImages],
    );

    const onDropRejected = useCallback((rejections: FileRejection[]) => {
        rejections.forEach(({ file, errors }) => {
            toast.error(`${file.name} was skipped`, { description: errors[0]?.message });
        });
    }, []);

    const hasImages = images.length > 0;
    const { getRootProps, getInputProps, isDragActive, open } = useDropzone({
        onDrop,
        onDropRejected,
        // In the workspace the whole panel accepts drops; clicks must not open the picker.
        noClick: hasImages,
        noKeyboard: hasImages,
        accept: {
            'image/*': ['.png', '.jpg', '.jpeg', '.webp'],
        },
    });

    const modelSaved = useDownloaded(`bg-${modelStatus.modelId}`);

    const handleProcess = (id: string) => {
        if (modelStatus.isReady) {
            processImage(id);
        } else if (modelSaved) {
            pendingIdRef.current = id;
            if (!modelStatus.isLoading) initModel();
        }
    };

    const handleSaveEdit = (blob: Blob) => {
        if (editingImageId) {
            updateImageResult(editingImageId, blob);
            setEditingImageId(null);
        }
    };

    // Start a model that is already downloaded, so the first image does not wait. Nothing is fetched here.
    useEffect(() => {
        if (modelSaved && !modelStatus.isReady && !modelStatus.isLoading && !modelStatus.error) initModel();
    }, [modelSaved, modelStatus.isReady, modelStatus.isLoading, modelStatus.error, initModel]);

    // Auto-process newly added images
    useEffect(() => {
        const idleImage = images.find((img) => img.status === 'idle');
        if (idleImage && modelSaved && !modelStatus.error) {
            if (modelStatus.isReady) {
                processImage(idleImage.id);
            } else if (!modelStatus.isLoading) {
                initModel();
            }
        }
    }, [images, modelSaved, modelStatus.isReady, modelStatus.isLoading, modelStatus.error, initModel, processImage]);

    useEffect(() => {
        if (modelStatus.isReady && pendingIdRef.current) {
            processImage(pendingIdRef.current);
            pendingIdRef.current = null;
        }
    }, [modelStatus.isReady, processImage]);

    const activeImage = images.find((img) => img.id === activeImageId) || images[images.length - 1];

    const modelPicker = (
        <div role="radiogroup" aria-label="AI model" className="inline-flex shrink-0 rounded-full bg-washi-deep p-1">
            {BG_MODEL_IDS.map((id) => (
                <button
                    key={id}
                    type="button"
                    role="radio"
                    aria-checked={modelStatus.modelId === id}
                    disabled={modelStatus.isLoading}
                    onClick={() => selectModel(id)}
                    className={cn(
                        'min-h-9 rounded-full px-4 text-sm font-medium transition-colors disabled:opacity-50',
                        modelStatus.modelId === id ? 'bg-solid text-white' : 'text-gray-700 hover:text-ink',
                    )}
                >
                    {BG_MODELS[id].label}
                </button>
            ))}
        </div>
    );

    // Initial upload view
    if (images.length === 0) {
        return (
            <div className="mx-auto w-full max-w-3xl space-y-6">
                <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
                    {modelPicker}
                    <p className="text-sm text-gray-600" role="status">
                        {modelStatus.error
                            ? `The model did not start: ${modelStatus.error}. Reload the page and try again.`
                            : modelSaved
                              ? 'Model downloaded. This tool works offline.'
                              : 'Download a model to remove backgrounds. High detail needs WebGPU.'}
                    </p>
                </div>
                <div className="panel p-4">
                    <DownloadRows ids={['bg-standard', 'bg-detailed']} />
                </div>

                <div
                    {...getRootProps()}
                    className={cn(
                        'dropzone cursor-pointer p-8 sm:p-12',
                        isDragActive && 'border-primary bg-primary-50',
                    )}
                >
                    <input {...getInputProps()} />
                    <div className="flex flex-col items-center justify-center gap-4 text-center">
                        <UploadSimple weight="bold" className="h-8 w-8 text-brand" />
                        <div className="space-y-2">
                            <p className="text-xl font-semibold text-ink">
                                {isDragActive ? 'Drop image here' : 'Select an image'}
                            </p>
                            <p className="text-gray-600">JPG, PNG or WebP</p>
                            <p className="text-xs text-gray-500">
                                Photos over 4096 px on the long side are processed at reduced size.
                            </p>
                        </div>
                        <Button size="lg" className="mt-4 pointer-events-none">
                            <Plus weight="bold" className="w-4 h-4 mr-2" />
                            Select image
                        </Button>
                    </div>
                </div>
                <DriveLinkImport onFile={(file) => onDrop([file])} />
                <p className="text-center text-sm text-gray-600">
                    Only want one object?{' '}
                    <Link href="/tools/click-to-cut" className="font-semibold text-brand underline">
                        Click to cut it out
                    </Link>
                </p>
            </div>
        );
    }

    // Workspace View
    return (
        <div
            {...getRootProps({
                className: cn(
                    'w-full space-y-6 rounded-xl',
                    isDragActive && 'outline-2 outline-dashed outline-primary-500 outline-offset-4',
                ),
            })}
        >
            <input {...getInputProps()} />
            {/* Header / Nav */}
            <div className="panel flex flex-col items-center justify-between gap-4 p-4 md:flex-row">
                <div className="flex items-center gap-3">
                    <span className="px-2 py-0.5 rounded-md bg-washi-deep text-gray-700 text-sm font-medium">
                        {images.length} image{images.length > 1 ? 's' : ''}
                    </span>
                </div>
                <div className="flex w-full flex-wrap items-center justify-center gap-2 md:w-auto">
                    {modelPicker}
                    <Button variant="outline" onClick={open} className="flex-1 md:flex-none">
                        <Plus weight="bold" className="w-4 h-4 mr-2" />
                        Add image
                    </Button>
                    <Button
                        variant="ghost"
                        className="text-error-600 hover:bg-error-50 hover:text-error-600"
                        onClick={reset}
                    >
                        <Trash weight="bold" className="w-4 h-4 mr-2" />
                        Clear all
                    </Button>
                </div>
            </div>

            {!modelSaved && (
                <div className="panel p-4">
                    <DownloadRows ids={[`bg-${modelStatus.modelId}`]} />
                    <p className="mt-2 text-xs text-gray-600">Your images wait here until the model is downloaded.</p>
                </div>
            )}

            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start lg:h-[calc(100vh-200px)] lg:min-h-150">
                {/* Thumbnails Sidebar */}
                <div className="panel lg:col-span-3 max-h-64 overflow-hidden flex flex-col lg:max-h-none lg:h-full">
                    <div className="p-4 border-b border-gray-200 font-medium text-sm text-gray-600">Images</div>
                    <div className="flex-1 overflow-y-auto p-3 space-y-2 scrollbar-thin">
                        <AnimatePresence>
                            {images.map((img) => (
                                <motion.div
                                    key={img.id}
                                    initial={{ opacity: 0, x: -20 }}
                                    animate={{ opacity: 1, x: 0 }}
                                    exit={{ opacity: 0, scale: 0.95 }}
                                    role="button"
                                    tabIndex={0}
                                    aria-label={`Show ${img.originalFile.name}`}
                                    aria-current={activeImage?.id === img.id}
                                    onClick={() => setActiveImageId(img.id)}
                                    onKeyDown={(e) => {
                                        if (e.key === 'Enter' || e.key === ' ') {
                                            e.preventDefault();
                                            setActiveImageId(img.id);
                                        }
                                    }}
                                    className={cn(
                                        'group flex items-center gap-3 p-2 rounded-lg cursor-pointer transition border',
                                        activeImage?.id === img.id
                                            ? 'bg-primary-50 border-primary-500 ring-1 ring-primary-500'
                                            : 'hover:bg-gray-50 border-transparent hover:border-gray-200',
                                    )}
                                >
                                    <div className="w-12 h-12 shrink-0 rounded-md overflow-hidden bg-gray-100 relative border border-gray-200">
                                        <Image
                                            src={img.resultUrl || img.originalUrl}
                                            alt=""
                                            fill
                                            className="object-cover"
                                            unoptimized
                                        />
                                        {img.status === 'done' && (
                                            <div className="absolute right-0 bottom-0 bg-affirm text-white p-0.5 rounded-tl-md">
                                                <CheckCircle weight="bold" className="w-3 h-3" />
                                            </div>
                                        )}
                                    </div>
                                    <div className="flex-1 min-w-0">
                                        <p
                                            className={cn(
                                                'text-xs font-medium truncate',
                                                activeImage?.id === img.id ? 'text-primary-900' : 'text-gray-700',
                                            )}
                                        >
                                            {img.originalFile.name}
                                        </p>
                                        <div className="text-xs text-gray-600 mt-0.5 flex items-center gap-1">
                                            {img.status === 'processing' && (
                                                <span className="text-primary-600">Processing...</span>
                                            )}
                                            {img.status === 'done' && <span className="text-success-700">Ready</span>}
                                            {img.status === 'error' && <span className="text-error-600">Failed</span>}
                                            {img.status === 'idle' && <span>Waiting…</span>}
                                            {img.status === 'cancelled' && <span>Cancelled</span>}
                                        </div>
                                    </div>
                                    <Button
                                        variant="remove"
                                        size="icon"
                                        aria-label={`Remove ${img.originalFile.name}`}
                                        className="h-6 w-6 opacity-0 group-hover:opacity-100 focus-visible:opacity-100 transition-opacity"
                                        onClick={(e) => {
                                            e.stopPropagation();
                                            removeImage(img.id);
                                        }}
                                    >
                                        <X weight="bold" className="w-3 h-3" />
                                    </Button>
                                </motion.div>
                            ))}
                        </AnimatePresence>
                    </div>
                </div>

                {/* Main Preview */}
                <div className="panel lg:col-span-9 h-120 flex flex-col overflow-hidden relative lg:h-full">
                    {activeImage ? (
                        <>
                            {/* Toolbar */}
                            <div className="p-4 border-b border-gray-200 flex items-center justify-between bg-surface z-10 shrink-0">
                                <div className="flex items-center gap-2">
                                    <Stack weight="bold" className="w-4 h-4 text-primary-600" />
                                    <span className="font-medium text-ink text-sm">Preview</span>
                                </div>
                                <div className="flex gap-2">
                                    {activeImage.status === 'done' && (
                                        <div className="flex gap-2">
                                            <Button
                                                variant="outline"
                                                size="sm"
                                                onClick={() => setEditingImageId(activeImage.id)}
                                            >
                                                <Pencil weight="bold" className="w-4 h-4 mr-2" />
                                                Edit
                                            </Button>
                                            <Button size="sm" onClick={() => downloadResult(activeImage)}>
                                                <DownloadSimple weight="bold" className="w-4 h-4 mr-2" />
                                                Download
                                            </Button>
                                        </div>
                                    )}
                                    {(activeImage.status === 'error' ||
                                        activeImage.status === 'cancelled' ||
                                        (activeImage.status === 'idle' && !modelStatus.isLoading)) && (
                                        <Button onClick={() => handleProcess(activeImage.id)} disabled={!modelSaved}>
                                            {activeImage.status === 'error' || activeImage.status === 'cancelled'
                                                ? 'Try again'
                                                : 'Remove background'}
                                        </Button>
                                    )}
                                </div>
                            </div>

                            {/* Canvas Wrapper */}
                            <div className="flex-1 bg-gray-50/50 relative flex items-center justify-center p-6 overflow-hidden">
                                <div className="relative w-full h-full lg:max-h-[calc(100vh-350px)] rounded-xl border border-gray-200 bg-surface flex items-center justify-center overflow-hidden">
                                    {/* Transparency Grid Pattern */}
                                    <div
                                        className="absolute inset-0 opacity-40 pointer-events-none z-0"
                                        style={{
                                            backgroundImage: `linear-gradient(45deg, #e5e7eb 25%, transparent 25%), linear-gradient(-45deg, #e5e7eb 25%, transparent 25%), linear-gradient(45deg, transparent 75%, #e5e7eb 75%), linear-gradient(-45deg, transparent 75%, #e5e7eb 75%)`,
                                            backgroundSize: '20px 20px',
                                            backgroundPosition: '0 0, 0 10px, 10px -10px, -10px 0px',
                                        }}
                                    />

                                    {activeImage.status === 'done' && activeImage.resultUrl ? (
                                        <div className="relative w-full h-full z-10 flex items-center justify-center">
                                            <CompareView
                                                before={activeImage.originalUrl}
                                                after={activeImage.resultUrl}
                                                zoom="fit"
                                                maxHeight="min(70vh, calc(100vh - 350px))"
                                                checkerboard
                                                beforeAlt={activeImage.originalFile.name}
                                                afterAlt={`${activeImage.originalFile.name} with the background removed`}
                                                beforeLabel="Original"
                                                afterLabel="Removed"
                                            />
                                        </div>
                                    ) : (
                                        <div className="relative w-full h-full z-10 p-4">
                                            <Image
                                                src={activeImage.originalUrl}
                                                alt={activeImage.originalFile.name}
                                                fill
                                                className="object-contain"
                                                unoptimized
                                            />
                                            {activeImage.status === 'processing' && (
                                                <div className="absolute inset-0 bg-surface/60 flex flex-col items-center justify-center z-20">
                                                    <div className="flex flex-col items-center panel p-6">
                                                        <div className="relative mb-4">
                                                            <div className="w-16 h-16 border-4 border-primary-100 border-t-primary-600 rounded-full animate-spin" />
                                                        </div>
                                                        <p className="font-semibold text-ink">Removing background...</p>
                                                        <Button
                                                            variant="outline"
                                                            size="sm"
                                                            className="mt-4"
                                                            onClick={() => cancelImage(activeImage.id)}
                                                        >
                                                            Cancel
                                                        </Button>
                                                    </div>
                                                </div>
                                            )}
                                        </div>
                                    )}
                                </div>
                            </div>
                        </>
                    ) : (
                        <EmptyState>No image selected</EmptyState>
                    )}
                </div>
            </div>

            {/* Render Editor Modal if active */}
            {editingImageId &&
                (() => {
                    const img = images.find((i) => i.id === editingImageId);
                    if (img && img.resultUrl) {
                        return (
                            <BackgroundEditor
                                originalUrl={img.originalUrl}
                                resultUrl={img.resultUrl}
                                onSave={handleSaveEdit}
                                onCancel={() => setEditingImageId(null)}
                            />
                        );
                    }
                    return null;
                })()}

            {/* Global Loader Indicator */}
            <AnimatePresence>
                {(modelStatus.isLoading || modelStatus.progress > 0) && !modelStatus.isReady && (
                    <motion.div
                        initial={{ opacity: 0, scale: 0.9 }}
                        animate={{ opacity: 1, scale: 1 }}
                        exit={{ opacity: 0, scale: 0.9 }}
                        role="status"
                        className="panel fixed bottom-4 right-4 z-50 flex max-w-[calc(100vw-2rem)] items-center gap-4 px-6 py-4 sm:bottom-8 sm:right-8 sm:max-w-sm"
                    >
                        <div className="relative shrink-0">
                            <div className="w-10 h-10 border-4 border-gray-200 border-t-primary-600 rounded-full animate-spin" />
                            <span className="absolute inset-0 flex items-center justify-center text-xs font-semibold text-primary-600">
                                {modelStatus.progress}%
                            </span>
                        </div>
                        <div>
                            <p className="font-semibold text-ink text-sm">Starting AI model</p>
                            <p className="text-xs text-gray-600 mt-0.5">
                                {BG_MODELS[modelStatus.modelId].label} model, read from this browser
                            </p>
                        </div>
                    </motion.div>
                )}
            </AnimatePresence>
        </div>
    );
}
