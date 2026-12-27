import { useState, useCallback, useEffect, useRef } from 'react';
import { toast } from 'sonner';
import { whenCachingReady } from '@/lib/service-worker';
import type { BgModelId, ModelStatus, ProcessedImage, WorkerRequest, WorkerResponse } from '../types';
import { useLeaveGuard } from '@/lib/leave-guard';

const INITIAL_STATUS: ModelStatus = {
    modelId: 'standard',
    isLoading: false,
    isReady: false,
    progress: 0,
    device: null,
    error: null,
};

function revokeUrls(image: ProcessedImage) {
    URL.revokeObjectURL(image.originalUrl);
    if (image.resultUrl) URL.revokeObjectURL(image.resultUrl);
}

/** Puts the result of one model on screen. */
function showResult(image: ProcessedImage, results: ProcessedImage['results'], modelId: BgModelId) {
    if (image.resultUrl) URL.revokeObjectURL(image.resultUrl);
    const resultBlob = results[modelId] ?? null;
    return {
        results,
        resultModel: modelId,
        resultBlob,
        resultUrl: resultBlob && URL.createObjectURL(resultBlob),
        status: 'done' as const,
        error: undefined,
    };
}

export function useBackgroundRemover() {
    const [images, setImages] = useState<ProcessedImage[]>([]);
    const [modelStatus, setModelStatus] = useState<ModelStatus>(INITIAL_STATUS);

    const workerRef = useRef<Promise<Worker> | null>(null);
    const imagesRef = useRef<ProcessedImage[]>([]);
    const modelIdRef = useRef<BgModelId>(INITIAL_STATUS.modelId);
    useLeaveGuard(images.some((image) => image.status === 'processing'));

    useEffect(() => {
        imagesRef.current = images;
    }, [images]);

    const setImageState = useCallback((id: string, patch: Partial<ProcessedImage>) => {
        setImages((prev) => prev.map((img) => (img.id === id ? { ...img, ...patch } : img)));
    }, []);

    const handleWorkerMessage = useCallback(
        (event: MessageEvent<WorkerResponse>) => {
            const message = event.data;
            switch (message.type) {
                case 'progress':
                    setModelStatus((prev) => ({ ...prev, isLoading: true, progress: message.progress }));
                    break;
                case 'device':
                    setModelStatus((prev) => ({ ...prev, device: message.device }));
                    break;
                case 'ready':
                    if (message.modelId !== modelIdRef.current) break;
                    setModelStatus((prev) => ({
                        ...prev,
                        isLoading: false,
                        isReady: true,
                        progress: 100,
                        error: null,
                    }));
                    break;
                case 'init-error':
                    setModelStatus((prev) => ({ ...prev, isLoading: false, isReady: false, error: message.error }));
                    toast.error('Could not load the AI model', { description: message.error });
                    break;
                case 'complete': {
                    const image = imagesRef.current.find((img) => img.id === message.id);
                    // The image was removed while it was being processed, or an earlier run already finished.
                    if (!image || image.results[message.modelId]) break;
                    const results = { ...image.results, [message.modelId]: message.result };
                    // Another model was chosen in the meantime, so this one is only kept for later.
                    const isChosen = message.modelId === modelIdRef.current;
                    setImageState(message.id, isChosen ? showResult(image, results, message.modelId) : { results });
                    break;
                }
                case 'process-error':
                    if (message.modelId !== modelIdRef.current) break;
                    setImageState(message.id, { status: 'error', error: message.error });
                    toast.error('Background removal failed', { description: message.error });
                    break;
            }
        },
        [setImageState],
    );

    const createWorker = useCallback(() => {
        // The worker starts after the offline cache is active, so its downloads are saved too.
        workerRef.current = whenCachingReady().then(() => {
            const worker = new Worker(new URL('../lib/bg-remover.worker.ts', import.meta.url), { type: 'module' });
            worker.onmessage = handleWorkerMessage;
            worker.onerror = () => {
                setModelStatus((prev) => ({ ...prev, isLoading: false, error: 'The background worker crashed' }));
            };
            return worker;
        });
    }, [handleWorkerMessage]);

    useEffect(() => {
        createWorker();
        return () => {
            void workerRef.current?.then((worker) => worker.terminate());
        };
    }, [createWorker]);

    useEffect(() => () => imagesRef.current.forEach(revokeUrls), []);

    const send = useCallback((request: WorkerRequest) => {
        void workerRef.current?.then((worker) => worker.postMessage(request));
    }, []);

    const initModel = useCallback(() => {
        if (modelStatus.isReady || modelStatus.isLoading) return;
        setModelStatus((prev) => ({ ...prev, isLoading: true, progress: 0, error: null }));
        send({ type: 'init', modelId: modelIdRef.current });
    }, [modelStatus.isReady, modelStatus.isLoading, send]);

    const selectModel = useCallback(
        (modelId: BgModelId) => {
            if (modelId === modelIdRef.current) return;
            modelIdRef.current = modelId;
            setModelStatus({ ...INITIAL_STATUS, modelId });
            // Pictures this model has not seen yet go back in line. The old result stays on screen until then.
            for (const image of imagesRef.current)
                setImageState(
                    image.id,
                    image.results[modelId]
                        ? showResult(image, image.results, modelId)
                        : { status: 'idle', error: undefined },
                );
        },
        [setImageState],
    );

    const addImages = useCallback((files: File[]) => {
        const newImages: ProcessedImage[] = files.map((file) => ({
            id: crypto.randomUUID(),
            originalFile: file,
            originalUrl: URL.createObjectURL(file),
            resultUrl: null,
            resultBlob: null,
            resultModel: null,
            results: {},
            status: 'idle',
        }));
        setImages((prev) => [...prev, ...newImages]);
    }, []);

    const processImage = useCallback(
        (imageId: string) => {
            const image = imagesRef.current.find((img) => img.id === imageId);
            if (!image) return;
            setImageState(imageId, { status: 'processing', error: undefined });
            send({ type: 'process', id: image.id, image: image.originalFile, modelId: modelIdRef.current });
        },
        [send, setImageState],
    );

    // An ONNX run cannot be interrupted, so stop the worker and start a fresh one. The model reloads from
    // the browser cache, and every other image still in progress goes back to waiting and is sent again.
    const cancelImage = useCallback(
        (imageId: string) => {
            void workerRef.current?.then((worker) => worker.terminate());
            createWorker();
            setModelStatus((prev) => ({ ...INITIAL_STATUS, modelId: prev.modelId }));
            setImages((prev) =>
                prev.map((img) => {
                    if (img.id === imageId) return { ...img, status: 'cancelled' };
                    return img.status === 'processing' ? { ...img, status: 'idle' } : img;
                }),
            );
        },
        [createWorker],
    );

    const removeImage = useCallback((imageId: string) => {
        const removed = imagesRef.current.find((img) => img.id === imageId);
        if (removed) revokeUrls(removed);
        setImages((prev) => prev.filter((img) => img.id !== imageId));
    }, []);

    const reset = useCallback(() => {
        imagesRef.current.forEach(revokeUrls);
        setImages([]);
    }, []);

    const downloadResult = useCallback((image: ProcessedImage) => {
        if (!image.resultUrl) return;
        const link = document.createElement('a');
        link.href = image.resultUrl;
        link.download = `${image.originalFile.name.replace(/\.[^/.]+$/, '')}-no-bg.png`;
        link.click();
    }, []);

    const updateImageResult = useCallback(
        (id: string, resultBlob: Blob) => {
            const image = imagesRef.current.find((img) => img.id === id);
            if (!image?.resultModel) return;
            const results = { ...image.results, [image.resultModel]: resultBlob };
            // An edit does not change whether the picture still waits for another model.
            setImageState(id, { ...showResult(image, results, image.resultModel), status: image.status });
        },
        [setImageState],
    );

    return {
        images,
        modelStatus,
        initModel,
        selectModel,
        addImages,
        processImage,
        cancelImage,
        removeImage,
        reset,
        downloadResult,
        updateImageResult,
    };
}
