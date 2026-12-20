import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { probe, type VideoInfo } from '@/lib/video-frames';
import {
    CAMERAS,
    DISTANCES,
    FOLLOWS,
    MAX_ZOOM,
    SHAPES,
    type CameraId,
    type DistanceId,
    type FollowId,
    type ShapeId,
} from '../constants';
import { cameraPath, outputSize } from '../lib/camera-path';
import { analyze, render, type Analysis } from '../lib/video';

export interface Source {
    file: File;
    url: string;
    info: VideoInfo;
}

export interface Settings {
    shape: ShapeId;
    distance: DistanceId;
    follow: FollowId;
    camera: CameraId;
}

export interface Progress {
    step: 'Finding faces' | 'Writing video';
    percent: number;
}

const message = (err: unknown) => (err instanceof Error ? err.message : 'The video could not be processed.');

export function useAutoFrame() {
    const [source, setSource] = useState<Source | null>(null);
    const [analysis, setAnalysis] = useState<Analysis | null>(null);
    const [settings, setSettings] = useState<Settings>({
        shape: 'vertical',
        distance: 'medium',
        follow: 'everyone',
        camera: 'normal',
    });
    const [progress, setProgress] = useState<Progress | null>(null);
    const [result, setResult] = useState<{ url: string; blob: Blob } | null>(null);
    const [saved, setSaved] = useState(false);
    const [error, setError] = useState<string | null>(null);
    const abortRef = useRef<AbortController | null>(null);

    useEffect(() => () => abortRef.current?.abort(), []);
    useEffect(() => () => void (source && URL.revokeObjectURL(source.url)), [source]);
    useEffect(() => () => void (result && URL.revokeObjectURL(result.url)), [result]);

    const load = useCallback(async (file: File) => {
        abortRef.current?.abort();
        setError(null);
        setAnalysis(null);
        setResult(null);
        try {
            const info = await probe(file);
            setSource({ file, url: URL.createObjectURL(file), info });
        } catch (err) {
            setSource(null);
            setError(message(err));
        }
    }, []);

    const crops = useMemo(() => {
        if (!analysis) return null;
        return cameraPath(
            analysis.faces,
            analysis.frame,
            analysis.fps,
            {
                aspect: SHAPES[settings.shape].value,
                faceHeights: DISTANCES[settings.distance].value,
                follow: FOLLOWS[settings.follow].value,
                settle: CAMERAS[settings.camera].value,
                maxZoom: MAX_ZOOM,
            },
            analysis.cuts,
        );
    }, [analysis, settings]);

    const size = source ? outputSize(source.info, SHAPES[settings.shape].value) : null;
    const facesFound = analysis ? analysis.faces.some((faces) => faces.length > 0) : null;

    const change = useCallback((next: Partial<Settings>) => {
        setSettings((current) => ({ ...current, ...next }));
        setResult(null);
    }, []);

    /** Runs `work` with progress reporting; cancelling is silent, other failures are shown. */
    const run = async <T>(
        step: Progress['step'],
        work: (signal: AbortSignal, report: (r: number) => void) => Promise<T>,
    ) => {
        const controller = new AbortController();
        abortRef.current = controller;
        setError(null);
        setProgress({ step, percent: 0 });
        try {
            return await work(controller.signal, (ratio) => setProgress({ step, percent: Math.round(ratio * 100) }));
        } catch (err) {
            if (!controller.signal.aborted) setError(message(err));
            return null;
        } finally {
            setProgress(null);
        }
    };

    const findFaces = async () => {
        if (!source) return;
        const found = await run('Finding faces', (signal, report) => analyze(source.file, signal, report));
        if (found) setAnalysis(found);
    };

    const save = async () => {
        if (!source || !analysis || !crops || !size) return;
        const blob = await run('Writing video', (signal, report) =>
            render(source.file, analysis.timestamps, crops, size, signal, report),
        );
        if (blob) {
            setResult({ url: URL.createObjectURL(blob), blob });
            setSaved(false);
        }
    };

    return {
        source,
        analysis,
        crops,
        size,
        facesFound,
        settings,
        progress,
        result,
        error,
        unsaved: Boolean(result) && !saved,
        load,
        change,
        findFaces,
        save,
        markSaved: () => setSaved(true),
        cancel: () => abortRef.current?.abort(),
    };
}
