'use client';

import { useCallback, useState, type PointerEvent } from 'react';
import { toast } from 'sonner';
import { useDropzone } from 'react-dropzone';
import { UploadSimple, DownloadSimple, ArrowCounterClockwise, Eye, EyeSlash, CircleNotch, UserFocus } from '@phosphor-icons/react/dist/ssr';
import { Button } from '@/components/ui/button';
import { Slider } from '@/components/ui/slider';
import { cn } from '@/lib/utils';
import { useFaceAnonymizer } from '../hooks/use-face-anonymizer';
import {
    SUPPORTED_IMAGE_TYPES,
    MAX_FILE_SIZE,
    MIN_INTENSITY,
    MAX_BLUR_INTENSITY,
    MAX_PIXELATE_INTENSITY,
} from '../constants';
import type { AnonymizationMode, ApplyMode } from '../types';

export function FaceAnonymizer() {
    const {
        imageUrl,
        imageDimensions,
        naturalDimensions,
        faces,
        mode,
        applyTo,
        intensity,
        status,
        canvasRef,
        handleImageUpload,
        toggleFaceSelection,
        addManualFace,
        selectAllFaces,
        deselectAllFaces,
        handleModeChange,
        setApplyTo,
        setIntensity,
        handleDownload,
        reset,
    } = useFaceAnonymizer();

    const onDrop = useCallback(
        (acceptedFiles: File[]) => {
            if (acceptedFiles[0]) handleImageUpload(acceptedFiles[0]);
        },
        [handleImageUpload],
    );

    const { getRootProps, getInputProps, isDragActive } = useDropzone({
        onDrop,
        accept: SUPPORTED_IMAGE_TYPES,
        multiple: false,
        maxSize: MAX_FILE_SIZE,
        onDropRejected: (rejections) => {
            toast.error(rejections[0]?.errors[0]?.message ?? 'This file is not supported');
        },
    });

    // Drag on the preview to cover a face the detector missed.
    const [draft, setDraft] = useState<{ x0: number; y0: number; x1: number; y1: number } | null>(null);

    const toNatural = (e: PointerEvent<HTMLDivElement>) => {
        const rect = e.currentTarget.getBoundingClientRect();
        const natW = naturalDimensions?.width ?? 1;
        const natH = naturalDimensions?.height ?? 1;
        return {
            x: Math.min(Math.max(0, ((e.clientX - rect.left) / rect.width) * natW), natW),
            y: Math.min(Math.max(0, ((e.clientY - rect.top) / rect.height) * natH), natH),
        };
    };

    const onPreviewPointerDown = (e: PointerEvent<HTMLDivElement>) => {
        if (e.target !== e.currentTarget && !(e.target instanceof HTMLCanvasElement)) return;
        e.currentTarget.setPointerCapture(e.pointerId);
        const { x, y } = toNatural(e);
        setDraft({ x0: x, y0: y, x1: x, y1: y });
    };

    const onPreviewPointerMove = (e: PointerEvent<HTMLDivElement>) => {
        if (!draft) return;
        const { x, y } = toNatural(e);
        setDraft({ ...draft, x1: x, y1: y });
    };

    const onPreviewPointerUp = () => {
        if (!draft) return;
        const x = Math.min(draft.x0, draft.x1);
        const y = Math.min(draft.y0, draft.y1);
        const w = Math.abs(draft.x1 - draft.x0);
        const h = Math.abs(draft.y1 - draft.y0);
        setDraft(null);
        // Ignore plain clicks; a region must be at least ~1% of the image.
        const minSide = Math.max(naturalDimensions?.width ?? 0, naturalDimensions?.height ?? 0) * 0.01;
        if (w >= minSide && h >= minSide) addManualFace(x, y, w, h);
    };

    const maxIntensity = mode === 'blur' ? MAX_BLUR_INTENSITY : MAX_PIXELATE_INTENSITY;

    // ── Upload zone ──────────────────────────────────────────────────────────
    if (!imageUrl) {
        return (
            <div className="w-full max-w-3xl mx-auto space-y-6">
                {status.isModelLoading && (
                    <div className="flex items-center justify-center gap-2 text-sm text-gray-600 bg-gray-50 border border-gray-200 rounded-xl px-4 py-3">
                        <CircleNotch className="w-4 h-4 animate-spin text-primary-500"  weight="duotone"/>
                        <span>Loading face detection model…</span>
                    </div>
                )}

                <div
                    {...getRootProps()}
                    className={cn(
                        'dropzone cursor-pointer p-8 sm:p-12',
                        isDragActive && 'border-primary bg-primary-50',
                    )}
                >
                    <input {...getInputProps()} />
                    <div className="flex flex-col items-center justify-center gap-4 text-center">
                        <div className="flex h-20 w-20 items-center justify-center rounded-2xl bg-primary-50">
                            <UserFocus
                                className={cn(
                                    'w-10 h-10 transition-colors',
                                    isDragActive ? 'text-primary-600' : 'text-primary-500',
                                )}
                             weight="duotone"/>
                        </div>
                        <div className="space-y-2">
                            <p className="text-xl font-semibold text-ink">
                                {isDragActive ? 'Drop your image here' : 'Select Image'}
                            </p>
                            <p className="text-sm text-gray-600 max-w-xs mx-auto">
                                Faces are detected automatically. Blur or pixelate all faces or only
                                the ones you pick.
                            </p>
                            <div className="flex flex-wrap justify-center gap-2 pt-2">
                                {['JPG', 'PNG', 'WebP'].map((fmt) => (
                                    <span
                                        key={fmt}
                                        className="px-2 py-1 bg-gray-100 font-mono text-xs text-gray-600 rounded"
                                    >
                                        {fmt}
                                    </span>
                                ))}
                            </div>
                        </div>
                        <Button
                            size="lg"
                            className="cursor-pointer"
                            type="button"
                        >
                            <UploadSimple className="w-4 h-4 mr-2"  weight="duotone"/>
                            Choose Image
                        </Button>
                    </div>
                </div>

                <ul className="grid gap-4 sm:grid-cols-3">
                    {[
                        ['Auto Detection', 'Faces are found instantly using AI — no manual marking needed.'],
                        ['Blur or Pixelate', 'Choose your preferred anonymization style and set the strength.'],
                        ['100% Private', 'Everything runs in your browser — no image ever leaves your device.'],
                    ].map(([title, desc]) => (
                        <li key={title} className="border-t border-dashed border-gray-300 pt-3">
                            <h2 className="font-semibold text-ink">{title}</h2>
                            <p className="text-sm text-gray-600 mt-1">{desc}</p>
                        </li>
                    ))}
                </ul>
            </div>
        );
    }

    // ── Workspace ─────────────────────────────────────────────────────────────
    const canvasW = imageDimensions?.width ?? 0;
    const canvasH = imageDimensions?.height ?? 0;
    const natW = naturalDimensions?.width ?? canvasW;
    const natH = naturalDimensions?.height ?? canvasH;
    // Overlays use percentages so they stay aligned when the canvas is scaled down by CSS.
    const pct = (value: number, total: number) => `${total > 0 ? (value / total) * 100 : 0}%`;

    return (
        <div className="w-full space-y-6">
            {/* Header */}
            <div className="panel flex flex-wrap items-center justify-between gap-4 px-4 py-2">
                <div className="flex items-center gap-3">
                    {status.isDetecting ? (
                        <span className="flex items-center gap-1.5 px-2 py-0.5 rounded-full bg-accent-100 text-accent-700 text-xs font-medium">
                            <CircleNotch className="w-3 h-3 animate-spin"  weight="duotone"/>
                            Detecting…
                        </span>
                    ) : faces.length > 0 ? (
                        <span className="px-2 py-0.5 rounded-full bg-primary-100 text-primary-700 text-xs font-medium">
                            {faces.length} face{faces.length !== 1 ? 's' : ''} detected
                        </span>
                    ) : (
                        <span className="px-2 py-0.5 rounded-full bg-gray-100 text-gray-600 text-xs font-medium">
                            No faces detected
                        </span>
                    )}
                </div>
                <Button variant="ghost" size="sm" className="text-gray-600" onClick={reset}>
                    <ArrowCounterClockwise className="w-4 h-4 mr-1.5"  weight="duotone"/>
                    New Image
                </Button>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
                {/* Canvas + overlay */}
                <div className="panel min-w-0 lg:col-span-8 overflow-hidden">
                    <div className="p-3 border-b border-gray-200 flex flex-wrap items-center justify-between gap-2">
                        <span className="text-sm font-medium text-gray-600">Preview</span>
                        <span className="text-xs text-gray-600">
                            {applyTo === 'selected' && faces.length > 0
                                ? 'Click a face box to select / deselect. Drag to add a missed face.'
                                : 'Drag on the image to cover a face that was missed.'}
                        </span>
                    </div>
                    <div className="p-4 flex items-center justify-center bg-washi min-h-75">
                        {status.isDetecting && faces.length === 0 ? (
                            <div className="flex flex-col items-center gap-3 text-gray-600">
                                <CircleNotch className="w-8 h-8 animate-spin text-primary-400"  weight="duotone"/>
                                <span className="text-sm">Detecting faces…</span>
                            </div>
                        ) : (
                            <div
                                className="relative touch-none cursor-crosshair"
                                style={{ width: canvasW, maxWidth: '100%', aspectRatio: `${canvasW} / ${canvasH}` }}
                                onPointerDown={onPreviewPointerDown}
                                onPointerMove={onPreviewPointerMove}
                                onPointerUp={onPreviewPointerUp}
                                onPointerCancel={() => setDraft(null)}
                            >
                                <canvas
                                    ref={canvasRef}
                                    width={canvasW}
                                    height={canvasH}
                                    aria-label={`Preview with ${faces.length} face${faces.length === 1 ? '' : 's'} marked`}
                                    className="rounded-lg w-full h-full block"
                                />
                                {draft && (
                                    <div
                                        aria-hidden="true"
                                        className="absolute border-2 border-dashed border-primary-500 bg-primary-500/10 pointer-events-none"
                                        style={{
                                            left: pct(Math.min(draft.x0, draft.x1), natW),
                                            top: pct(Math.min(draft.y0, draft.y1), natH),
                                            width: pct(Math.abs(draft.x1 - draft.x0), natW),
                                            height: pct(Math.abs(draft.y1 - draft.y0), natH),
                                        }}
                                    />
                                )}

                                {/* Face selection overlays */}
                                {faces.map((face, idx) => {
                                    const left = pct(face.topLeft[0], natW);
                                    const top = pct(face.topLeft[1], natH);
                                    const width = pct(face.bottomRight[0] - face.topLeft[0], natW);
                                    const height = pct(face.bottomRight[1] - face.topLeft[1], natH);
                                    const isActive = applyTo === 'all' || face.selected;

                                    return (
                                        <button
                                            key={face.id}
                                            type="button"
                                            tabIndex={applyTo === 'selected' ? 0 : -1}
                                            aria-pressed={applyTo === 'selected' ? face.selected : undefined}
                                            aria-label={`Face ${idx + 1}`}
                                            onClick={() =>
                                                applyTo === 'selected' && toggleFaceSelection(face.id)
                                            }
                                            className={cn(
                                                'absolute border-2 rounded-sm transition group',
                                                applyTo === 'selected'
                                                    ? 'cursor-pointer'
                                                    : 'cursor-default pointer-events-none',
                                                isActive
                                                    ? 'border-primary-500 bg-primary-500/10'
                                                    : 'border-gray-400/70 bg-gray-400/5',
                                            )}
                                            style={{ left, top, width, height }}
                                            title={
                                                applyTo === 'selected'
                                                    ? face.selected
                                                        ? 'Click to deselect'
                                                        : 'Click to select'
                                                    : `Face ${idx + 1}`
                                            }
                                        >
                                            <span
                                                className={cn(
                                                    'absolute -top-5 left-0 text-[10px] font-semibold px-1 rounded leading-none py-0.5',
                                                    isActive
                                                        ? 'bg-primary-500 text-white'
                                                        : 'bg-gray-400 text-white',
                                                )}
                                            >
                                                {idx + 1}
                                            </span>
                                            {applyTo === 'selected' && (
                                                <span className="absolute inset-0 flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity">
                                                    {face.selected ? (
                                                        <EyeSlash className="w-4 h-4 text-primary-600 drop-shadow-sm"  weight="duotone"/>
                                                    ) : (
                                                        <Eye className="w-4 h-4 text-gray-600 drop-shadow-sm"  weight="duotone"/>
                                                    )}
                                                </span>
                                            )}
                                        </button>
                                    );
                                })}
                            </div>
                        )}
                    </div>
                </div>

                {/* Controls */}
                <div className="lg:col-span-4 space-y-4">
                    {/* Effect */}
                    <div className="panel p-4 space-y-3">
                        <p className="text-sm font-semibold text-ink">Effect</p>
                        <div className="grid grid-cols-2 gap-2">
                            {(['blur', 'pixelate'] as AnonymizationMode[]).map((m) => (
                                <button
                                    key={m}
                                    onClick={() => handleModeChange(m)}
                                    className={cn(
                                        'min-h-11 rounded-full px-4 text-sm font-medium transition-colors',
                                        mode === m
                                            ? 'bg-ink text-white'
                                            : 'bg-washi-deep text-ink hover:bg-primary-100',
                                    )}
                                >
                                    {m === 'blur' ? 'Blur' : 'Pixelate'}
                                </button>
                            ))}
                        </div>

                        <div className="space-y-2 pt-1">
                            <div className="flex items-center justify-between">
                                <p className="text-sm font-medium text-gray-600">Intensity</p>
                                <span className="text-sm font-semibold text-ink">{intensity}</span>
                            </div>
                            <Slider
                                min={MIN_INTENSITY}
                                max={maxIntensity}
                                step={1}
                                value={[intensity]}
                                onValueChange={([val]) => setIntensity(val)}
                            />
                            <div className="flex justify-between text-xs text-gray-600">
                                <span>Subtle</span>
                                <span>Strong</span>
                            </div>
                        </div>
                    </div>

                    {/* Apply to */}
                    <div className="panel p-4 space-y-3">
                        <p className="text-sm font-semibold text-ink">Apply To</p>
                        <div className="grid grid-cols-2 gap-2">
                            {(
                                [
                                    { value: 'all', label: 'All Faces' },
                                    { value: 'selected', label: 'Selected' },
                                ] as { value: ApplyMode; label: string }[]
                            ).map(({ value, label }) => (
                                <button
                                    key={value}
                                    onClick={() => setApplyTo(value)}
                                    className={cn(
                                        'min-h-11 rounded-full px-4 text-sm font-medium transition-colors',
                                        applyTo === value
                                            ? 'bg-ink text-white'
                                            : 'bg-washi-deep text-ink hover:bg-primary-100',
                                    )}
                                >
                                    {label}
                                </button>
                            ))}
                        </div>
                        {applyTo === 'selected' && faces.length > 0 && (
                            <div className="flex items-center gap-2 pt-1">
                                <button
                                    onClick={selectAllFaces}
                                    className="min-h-11 text-sm text-primary hover:underline"
                                >
                                    Select all
                                </button>
                                <span aria-hidden="true" className="text-gray-300">|</span>
                                <button
                                    onClick={deselectAllFaces}
                                    className="min-h-11 text-sm text-gray-600 hover:underline"
                                >
                                    Deselect all
                                </button>
                            </div>
                        )}
                        {applyTo === 'selected' && (
                            <p className="text-xs text-gray-600">
                                Click a face box in the preview to toggle.
                            </p>
                        )}
                    </div>

                    {/* Error */}
                    {status.error && (
                        <div className="bg-error-50 rounded-xl p-3 text-sm text-error-600">
                            {status.error}
                        </div>
                    )}

                    {/* Download */}
                    <Button
                        onClick={handleDownload}
                        disabled={status.isDetecting}
                        className="w-full"
                        size="lg"
                    >
                        <DownloadSimple className="w-4 h-4 mr-2"  weight="duotone"/>
                        Download PNG
                    </Button>
                    <p className="text-xs text-gray-600 text-center">Saved at full original resolution</p>
                </div>
            </div>
        </div>
    );
}
