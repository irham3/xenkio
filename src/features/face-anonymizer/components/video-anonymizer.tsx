'use client';

import { type ReactNode, useEffect, useRef, useState } from 'react';
import { DownloadSimple, UserFocus } from '@phosphor-icons/react/dist/ssr';
import { DownloadRows } from '@/components/tools/download-rows';
import { Progress } from '@/components/ui/progress';
import { Slider } from '@/components/ui/slider';
import { useDownloaded } from '@/lib/downloads/use-downloads';
import { useLeaveGuard } from '@/lib/leave-guard';
import { formatDuration } from '@/features/sound-recorder/lib/format';
import {
    DEFAULT_BLUR_INTENSITY,
    DEFAULT_PIXELATE_INTENSITY,
    FACE_PADDING_RATIO,
    MAX_PADDING_PERCENT,
} from '../constants';
import type { AnonymizationMode } from '../types';
import { analyze, previewFrame, probe, render, type Analysis, type Cover, type VideoInfo } from '../lib/video';
import { EffectControls } from './effect-controls';

const message = (err: unknown) => (err instanceof Error ? err.message : 'The video could not be processed.');

export function VideoAnonymizer({ file, another }: { file: File; another: ReactNode }) {
    const modelSaved = useDownloaded('face');
    const [info, setInfo] = useState<VideoInfo | null>(null);
    const [error, setError] = useState<string | null>(null);
    const [seconds, setSeconds] = useState(0);
    const [mode, setMode] = useState<AnonymizationMode>('blur');
    const [intensity, setIntensity] = useState(DEFAULT_BLUR_INTENSITY);
    const [padding, setPadding] = useState(FACE_PADDING_RATIO * 100);
    const [faceCount, setFaceCount] = useState<number | null>(null);
    const [progress, setProgress] = useState<{ step: string; percent: number } | null>(null);
    const [result, setResult] = useState<string | null>(null);

    const canvasRef = useRef<HTMLCanvasElement>(null);
    const abortRef = useRef<AbortController | null>(null);
    const analysisRef = useRef<Analysis | null>(null);
    const previewQueue = useRef(Promise.resolve());
    useLeaveGuard(progress !== null);

    useEffect(() => () => abortRef.current?.abort(), []);
    useEffect(
        () => () => {
            if (result) URL.revokeObjectURL(result);
        },
        [result],
    );

    useEffect(() => {
        probe(file).then(setInfo, (err) => setError(message(err)));
    }, [file]);

    // One preview at a time, and only the latest choice is drawn.
    useEffect(() => {
        if (!info || !modelSaved) return;
        let stale = false;
        const style = { mode, intensity, padding: padding / 100 };
        previewQueue.current = previewQueue.current.then(async () => {
            const canvas = canvasRef.current;
            if (stale || !canvas) return;
            try {
                const count = await previewFrame(file, seconds, canvas, style);
                if (!stale) setFaceCount(count);
            } catch (err) {
                if (!stale) setError(message(err));
            }
        });
        return () => {
            stale = true;
        };
    }, [file, info, modelSaved, seconds, mode, intensity, padding]);

    const start = async () => {
        const controller = new AbortController();
        abortRef.current = controller;
        const style: Cover = { mode, intensity, padding: padding / 100 };
        const track = (step: string) => (ratio: number) => setProgress({ step, percent: Math.round(ratio * 100) });
        setError(null);
        setResult(null);
        try {
            track('Finding faces')(0);
            // Faces do not move when the effect changes, so one search serves every render.
            analysisRef.current ??= await analyze(file, controller.signal, track('Finding faces'));
            if (!analysisRef.current.faces.some((faces) => faces.length > 0)) {
                setError('No faces were detected. No video was exported. Try a clip with clearer faces.');
                return;
            }
            track('Writing video')(0);
            const blob = await render(file, analysisRef.current, style, controller.signal, track('Writing video'));
            setResult(URL.createObjectURL(blob));
        } catch (err) {
            if (!controller.signal.aborted) setError(message(err));
        } finally {
            setProgress(null);
        }
    };

    const busy = progress !== null;
    const outputName = `${file.name.replace(/\.[^/.]+$/, '')}-anonymized.mp4`;

    return (
        <div className="w-full space-y-6">
            <p className="truncate text-xl font-semibold text-ink">
                {file.name}
                {info && ` · ${info.width}×${info.height} · ${formatDuration(Math.round(info.duration))}`}
            </p>

            {!modelSaved && (
                <div className="panel p-4">
                    <DownloadRows ids={['face']} />
                    <p className="mt-2 text-[0.9375rem] text-gray-600">
                        Videos need face detection. Download it under Models and engines above to continue.
                    </p>
                </div>
            )}

            <div className="grid items-start gap-x-10 gap-y-8 min-[54rem]:grid-cols-[minmax(0,1fr)_19rem]">
                <div className="tool-stage min-w-0 space-y-3">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                        <span className="font-medium text-ink">{result ? 'Result' : 'Preview'}</span>
                        {!result && faceCount !== null && (
                            <span className="text-[0.9375rem] text-gray-600" role="status">
                                {faceCount} face{faceCount === 1 ? '' : 's'} in this frame
                            </span>
                        )}
                    </div>
                    <div className="space-y-4">
                        {result ? (
                            <video src={result} controls playsInline className="mx-auto max-h-[60vh] rounded-lg" />
                        ) : (
                            <canvas
                                ref={canvasRef}
                                width={info?.width ?? 16}
                                height={info?.height ?? 9}
                                aria-label="Preview frame with faces covered"
                                className="mx-auto max-h-[60vh] max-w-full rounded-lg"
                            />
                        )}
                        {!result && info && (
                            <Slider
                                aria-label="Preview time in seconds"
                                min={0}
                                max={Math.max(0, info.duration - 0.05)}
                                step={0.1}
                                disabled={busy}
                                value={[seconds]}
                                onValueChange={([value]) => setSeconds(value)}
                            />
                        )}
                    </div>
                    {another}
                </div>

                <div className="tool-side min-w-0 space-y-5">
                    <div className="space-y-5">
                        <EffectControls
                            mode={mode}
                            intensity={intensity}
                            disabled={busy}
                            onModeChange={(next) => {
                                setMode(next);
                                setIntensity(next === 'blur' ? DEFAULT_BLUR_INTENSITY : DEFAULT_PIXELATE_INTENSITY);
                                setResult(null);
                            }}
                            onIntensityChange={(next) => {
                                setIntensity(next);
                                setResult(null);
                            }}
                        />
                        <div className="space-y-2">
                            <div className="flex items-center justify-between gap-3 text-ink">
                                <p className="font-medium">Box padding</p>
                                <span className="tabular-nums">{padding}%</span>
                            </div>
                            <Slider
                                aria-label="Box padding"
                                min={0}
                                max={MAX_PADDING_PERCENT}
                                step={5}
                                disabled={busy}
                                value={[padding]}
                                onValueChange={([value]) => {
                                    setPadding(value);
                                    setResult(null);
                                }}
                            />
                        </div>
                    </div>

                    {error && (
                        <div role="alert" className="bg-error-50 p-3 font-medium text-error-600">
                            {error}
                        </div>
                    )}

                    {progress ? (
                        <div className="space-y-3">
                            <p className="text-ink">
                                {progress.step}, {progress.percent}%
                            </p>
                            <Progress value={progress.percent} role="progressbar" aria-label={progress.step} />
                            <button type="button" className="btn-secondary" onClick={() => abortRef.current?.abort()}>
                                Cancel
                            </button>
                        </div>
                    ) : result ? (
                        <a href={result} download={outputName} className="btn-primary">
                            <DownloadSimple className="size-4" weight="bold" />
                            Download MP4
                        </a>
                    ) : (
                        <button type="button" className="btn-primary" disabled={!modelSaved || !info} onClick={start}>
                            <UserFocus className="size-4" weight="bold" />
                            Anonymize video
                        </button>
                    )}
                    {result && (
                        <p className="text-[0.9375rem] text-gray-600 ">
                            Watch the entire video before sharing. The detector can miss faces.
                        </p>
                    )}
                </div>
            </div>
        </div>
    );
}
