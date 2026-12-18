'use client';

import { useEffect, useState } from 'react';
import { useDownloaded } from '@/lib/downloads/use-downloads';
import { FACE_MESH_DOWNLOAD, findFaces, type Face } from './landmarker';

export type FaceSearch =
    | { state: 'waiting' }
    | { state: 'finding' }
    | { state: 'found'; faces: Face[] }
    | { state: 'failed'; message: string };

/** Finds the faces in a picture once the face model is saved. */
export function useFaces(image: HTMLCanvasElement | null): { ready: boolean; search: FaceSearch } {
    const ready = useDownloaded(FACE_MESH_DOWNLOAD);
    const [result, setResult] = useState<{ image: HTMLCanvasElement; search: FaceSearch } | null>(null);

    useEffect(() => {
        if (!image || !ready) return;
        let current = true;
        findFaces(image).then(
            (faces) => current && setResult({ image, search: { state: 'found', faces } }),
            (problem: unknown) =>
                current &&
                setResult({
                    image,
                    search: {
                        state: 'failed',
                        message: problem instanceof Error ? problem.message : 'The faces could not be found.',
                    },
                }),
        );
        return () => {
            current = false;
        };
    }, [image, ready]);

    if (!image || !ready) return { ready, search: { state: 'waiting' } };
    if (result?.image !== image) return { ready, search: { state: 'finding' } };
    return { ready, search: result.search };
}
