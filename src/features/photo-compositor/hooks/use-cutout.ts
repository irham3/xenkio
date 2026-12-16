import { useCallback, useEffect, useRef, useState } from 'react';
import { useBackgroundRemover } from '@/features/background-remover/hooks/use-background-remover';
import { useDownloaded } from '@/lib/downloads/use-downloads';

interface Decoded {
    source: Blob;
    bitmap: ImageBitmap;
}

/**
 * One subject cut out with Background Remover's worker and models. The model starts only when it is
 * already saved on this device; nothing is downloaded from here.
 */
export function useCutout() {
    const { images, modelStatus, initModel, selectModel, addImages, processImage, cancelImage, reset } =
        useBackgroundRemover();
    const image = images.at(-1) ?? null;
    const modelSaved = useDownloaded(`bg-${modelStatus.modelId}`);
    const [decoded, setDecoded] = useState<Decoded | null>(null);
    // A cancelled cut-out runs again only when the person asks.
    const retryRef = useRef(false);

    useEffect(() => {
        if (!image || !modelSaved || modelStatus.error) return;
        const wanted = image.status === 'idle' || (image.status === 'cancelled' && retryRef.current);
        if (!wanted) return;
        if (modelStatus.isReady) {
            retryRef.current = false;
            processImage(image.id);
        } else if (!modelStatus.isLoading) {
            initModel();
        }
    }, [image, modelSaved, modelStatus.isReady, modelStatus.isLoading, modelStatus.error, initModel, processImage]);

    const result = image?.resultBlob ?? null;
    useEffect(() => {
        if (!result) return;
        let live = true;
        void createImageBitmap(result).then((bitmap) => {
            if (live) setDecoded({ source: result, bitmap });
            else bitmap.close();
        });
        return () => {
            live = false;
        };
    }, [result]);

    // The old bitmap is released once a new one replaces it.
    const previous = useRef<ImageBitmap | null>(null);
    useEffect(() => {
        if (previous.current && previous.current !== decoded?.bitmap) previous.current.close();
        previous.current = decoded?.bitmap ?? null;
    }, [decoded]);

    const setSubject = useCallback(
        (file: File) => {
            retryRef.current = false;
            reset();
            addImages([file]);
        },
        [reset, addImages],
    );

    const cancel = useCallback(() => {
        if (image) cancelImage(image.id);
    }, [image, cancelImage]);

    const retry = useCallback(() => {
        if (!image) return;
        retryRef.current = true;
        if (modelStatus.isReady) {
            retryRef.current = false;
            processImage(image.id);
        } else if (!modelStatus.isLoading) {
            initModel();
        }
    }, [image, modelStatus.isReady, modelStatus.isLoading, processImage, initModel]);

    return {
        image,
        cutout: decoded && decoded.source === result ? decoded.bitmap : null,
        modelStatus,
        modelSaved,
        selectModel,
        setSubject,
        cancel,
        retry,
    };
}
