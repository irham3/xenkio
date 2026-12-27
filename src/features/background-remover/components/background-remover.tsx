'use client';

import { AddFiles, StartSheet } from '@/components/tools/start-sheet';
import { CutoutScene } from './cutout-scene';
import Link from 'next/link';

import Image from 'next/image';
import { useState, useCallback, useEffect, useRef } from 'react';
import { useDropzone, type FileRejection } from '@/lib/file-drop';
import { toast } from 'sonner';
import { AnimatePresence, motion } from 'motion/react';
import { X, DownloadSimple, Pencil } from '@phosphor-icons/react/dist/ssr';
import { DownloadRows } from '@/components/tools/download-rows';
import { Button } from '@/components/ui/button';
import { useDownloaded } from '@/lib/downloads/use-downloads';
import { Choices } from '@/components/tools/spread';
import { cn } from '@/lib/utils';
import { useBackgroundRemover } from '../hooks/use-background-remover';
import { BG_MODELS, BG_MODEL_IDS } from '../constants';
import { CompareView } from '@/components/tools/compare-view';
import { BackgroundEditor } from './background-editor';

const STATUS_WORDS = {
    idle: 'Waiting…',
    processing: 'Processing…',
    done: 'Ready',
    error: 'Failed',
    cancelled: 'Cancelled',
} as const;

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
    const dropzone = useDropzone({
        onDrop,
        onDropRejected,
        // In the workspace the whole panel accepts drops; clicks must not open the picker.
        noClick: hasImages,
        noKeyboard: hasImages,
        accept: {
            'image/*': ['.png', '.jpg', '.jpeg', '.webp'],
        },
    });
    const { getRootProps, isDragActive } = dropzone;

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
        <fieldset disabled={modelStatus.isLoading}>
            <Choices
                showLegend
                legend="AI model"
                name="bg-model"
                value={modelStatus.modelId}
                options={BG_MODEL_IDS.map((id) => ({ value: id, label: BG_MODELS[id].label }))}
                onChange={selectModel}
            />
        </fieldset>
    );

    // Initial upload view
    if (images.length === 0) {
        return (
            <div className="mx-auto w-full max-w-3xl space-y-6">
                <StartSheet
                    dropzone={dropzone}
                    title="Drop a photo here"
                    hint="JPG, PNG or WebP. Photos over 4096 px on the long side are processed at reduced size"
                    action="Choose a photo"
                    onFiles={onDrop}
                    sample={{ label: 'Try a NASA photo', files: ['photo'] }}
                    scene={<CutoutScene />}
                />

                <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
                    {modelPicker}
                    <p className="text-gray-600" role="status">
                        {modelStatus.error
                            ? `The model did not start: ${modelStatus.error}. Reload the page and try again.`
                            : 'High detail finds whole animals and objects better, and fine edges such as hair. It needs a browser with WebGPU'}
                    </p>
                </div>
                <DownloadRows ids={[`bg-${modelStatus.modelId}`]} />

                <p className="text-center text-gray-600">
                    Only want one object?{' '}
                    <Link href="/tools/click-to-cut" className="link-action">
                        Click to cut it out
                    </Link>
                </p>
            </div>
        );
    }

    // Workspace View
    const canStart =
        activeImage &&
        (activeImage.status === 'error' ||
            activeImage.status === 'cancelled' ||
            (activeImage.status === 'idle' && !modelStatus.isLoading));

    return (
        <div
            {...getRootProps({
                className: cn('w-full space-y-6', isDragActive && 'outline-2 outline-offset-4 outline-primary-500'),
            })}
        >
            {!modelSaved && (
                <div className="space-y-2">
                    <DownloadRows ids={[`bg-${modelStatus.modelId}`]} />
                    <p className="text-gray-600">
                        {activeImage.resultUrl && activeImage.resultModel
                            ? `This is still the ${BG_MODELS[activeImage.resultModel].label} result. Download ${BG_MODELS[modelStatus.modelId].label} to redo it.`
                            : 'Your images wait here until you download the model under Models and engines above'}
                    </p>
                </div>
            )}

            <div className="grid items-start gap-x-10 gap-y-8 min-[54rem]:grid-cols-[minmax(0,1fr)_19rem]">
                <div className="tool-stage min-w-0 space-y-4">
                    {activeImage.resultUrl ? (
                        <CompareView
                            before={activeImage.originalUrl}
                            after={activeImage.resultUrl}
                            zoom="fit"
                            maxHeight="70vh"
                            checkerboard
                            beforeAlt={activeImage.originalFile.name}
                            afterAlt={`${activeImage.originalFile.name} with the background removed`}
                            beforeLabel="Original"
                            afterLabel={activeImage.resultModel ? BG_MODELS[activeImage.resultModel].label : 'Removed'}
                        />
                    ) : (
                        <div className="relative h-[min(30rem,90vw)] max-h-[70vh]">
                            <Image
                                src={activeImage.originalUrl}
                                alt={activeImage.originalFile.name}
                                fill
                                className="object-contain"
                                unoptimized
                            />
                        </div>
                    )}

                    {activeImage.status === 'processing' && (
                        <div role="status" className="flex flex-wrap items-center gap-4">
                            <span className="size-6 animate-spin rounded-full border-2 border-primary-100 border-t-primary-600" />
                            <p className="font-medium text-ink">
                                Removing background with {BG_MODELS[modelStatus.modelId].label}…
                            </p>
                            <button type="button" className="btn-secondary" onClick={() => cancelImage(activeImage.id)}>
                                Cancel
                            </button>
                        </div>
                    )}

                    <div className="flex flex-wrap items-center gap-3">
                        {activeImage.resultUrl && activeImage.status !== 'processing' && (
                            <>
                                <button
                                    type="button"
                                    className="btn-primary"
                                    onClick={() => downloadResult(activeImage)}
                                >
                                    <DownloadSimple weight="bold" className="size-4" />
                                    Download
                                </button>
                                <button
                                    type="button"
                                    className="btn-secondary"
                                    onClick={() => setEditingImageId(activeImage.id)}
                                >
                                    <Pencil weight="bold" className="size-4" />
                                    Edit
                                </button>
                            </>
                        )}
                        {canStart && (
                            <button
                                type="button"
                                className="btn-primary"
                                onClick={() => handleProcess(activeImage.id)}
                                disabled={!modelSaved}
                            >
                                {activeImage.status === 'idle' ? 'Remove background' : 'Try again'}
                            </button>
                        )}
                        {/* The wrapper stops a drop here from also reaching the page. */}
                        <div onDrop={(event) => event.stopPropagation()}>
                            <AddFiles dropzone={dropzone} label="Add more images" />
                        </div>
                    </div>
                </div>

                <div className="tool-side min-w-0 space-y-5">
                    <div className="space-y-1">
                        {modelPicker}
                        {modelStatus.modelId === 'standard' && (
                            <p className="text-gray-600">Part of it missing? Try High detail.</p>
                        )}
                    </div>
                    <div>
                        <h2 className="text-lg font-semibold text-ink">
                            {images.length} image{images.length > 1 ? 's' : ''}
                        </h2>
                        <ul className="max-h-96 divide-y divide-dashed divide-gray-300 overflow-y-auto">
                            <AnimatePresence>
                                {images.map((img) => (
                                    <motion.li
                                        key={img.id}
                                        initial={{ opacity: 0, x: -20 }}
                                        animate={{ opacity: 1, x: 0 }}
                                        exit={{ opacity: 0, scale: 0.95 }}
                                        className={cn(
                                            'flex items-center gap-1',
                                            activeImage.id === img.id && 'bg-primary-50',
                                        )}
                                    >
                                        <button
                                            type="button"
                                            aria-label={`Show ${img.originalFile.name}`}
                                            aria-current={activeImage.id === img.id}
                                            onClick={() => setActiveImageId(img.id)}
                                            className="flex min-h-16 min-w-0 flex-1 cursor-pointer items-center gap-3 p-2 text-left"
                                        >
                                            <span className="relative size-12 shrink-0 overflow-hidden bg-washi-deep">
                                                <Image
                                                    src={img.resultUrl || img.originalUrl}
                                                    alt=""
                                                    fill
                                                    className="object-cover"
                                                    unoptimized
                                                />
                                            </span>
                                            <span className="min-w-0 flex-1">
                                                <span className="block truncate font-medium text-ink">
                                                    {img.originalFile.name}
                                                </span>
                                                <span className="block text-[0.9375rem] text-gray-600">
                                                    {STATUS_WORDS[img.status]}
                                                </span>
                                            </span>
                                        </button>
                                        <Button
                                            variant="remove"
                                            size="icon"
                                            aria-label={`Remove ${img.originalFile.name}`}
                                            className="size-11"
                                            onClick={() => removeImage(img.id)}
                                        >
                                            <X weight="bold" className="size-4" />
                                        </Button>
                                    </motion.li>
                                ))}
                            </AnimatePresence>
                        </ul>
                    </div>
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
                            <p className="font-semibold text-ink">Starting AI model</p>
                            <p className="mt-0.5 text-[0.9375rem] text-gray-600">
                                {BG_MODELS[modelStatus.modelId].label} model, read from this browser
                            </p>
                        </div>
                    </motion.div>
                )}
            </AnimatePresence>
        </div>
    );
}
