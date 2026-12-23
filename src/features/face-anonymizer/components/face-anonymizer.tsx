'use client';

import { AddFiles, StartSheet } from '@/components/tools/start-sheet';
import { FaceAnonymizerScene } from './face-anonymizer-scene';
import { useCallback, useState, type PointerEvent } from 'react';
import { toast } from 'sonner';
import { useDropzone } from '@/lib/file-drop';
import { DownloadSimple, Eye, EyeSlash, CircleNotch } from '@phosphor-icons/react/dist/ssr';
import { useRegisterModels } from '@/components/tools/models-context';
import { cn } from '@/lib/utils';
import { useFaceAnonymizer } from '../hooks/use-face-anonymizer';
import { SUPPORTED_IMAGE_TYPES, SUPPORTED_VIDEO_TYPES } from '../constants';
import { EffectControls } from './effect-controls';
import { Choices } from '@/components/tools/spread';
import { VideoAnonymizer } from './video-anonymizer';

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
        modelSaved,
        canvasRef,
        handleImageUpload,
        toggleFaceSelection,
        addManualFace,
        selectAllFaces,
        deselectAllFaces,
        handleModeChange,
        setApplyTo,
        setIntensity,
        canDownload,
        handleDownload,
    } = useFaceAnonymizer();

    useRegisterModels(['face']);
    const [video, setVideo] = useState<File | null>(null);
    const open = useCallback(
        (file: File) => {
            setVideo(null);
            if (file.type.startsWith('video/') || /\.(mp4|m4v|mov|webm|mkv)$/i.test(file.name)) setVideo(file);
            else handleImageUpload(file);
        },
        [handleImageUpload],
    );
    const onDrop = useCallback(
        (acceptedFiles: File[]) => {
            if (acceptedFiles[0]) open(acceptedFiles[0]);
        },
        [open],
    );

    const dropzone = useDropzone({
        onDrop,
        accept: { ...SUPPORTED_IMAGE_TYPES, ...SUPPORTED_VIDEO_TYPES },
        multiple: false,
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

    // ── Upload zone ──────────────────────────────────────────────────────────
    const another = <AddFiles dropzone={dropzone} label="Choose another file" />;
    if (video) return <VideoAnonymizer key={video.name + video.size} file={video} another={another} />;

    if (!imageUrl) {
        return (
            <div className="w-full space-y-6">
                {status.isModelLoading && (
                    <div className="flex items-center justify-center gap-2 text-gray-700">
                        <CircleNotch className="w-4 h-4 animate-spin text-primary-700" weight="bold" />
                        <span>Starting face detection…</span>
                    </div>
                )}

                <StartSheet
                    dropzone={dropzone}
                    title="Drop a photo or video here"
                    hint="JPG, PNG, WebP, MP4, MOV or WebM"
                    action="Choose a file"
                    scene={<FaceAnonymizerScene />}
                    onFiles={([file]) => open(file)}
                />
                {!modelSaved && (
                    <p className="text-[0.9375rem] text-gray-600">
                        On photos you can draw boxes by hand. Download Face finder for automatic detection or video.
                    </p>
                )}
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
            <div className="grid items-start gap-x-10 gap-y-8 min-[54rem]:grid-cols-[minmax(0,1fr)_19rem]">
                {/* Canvas + overlay */}
                <div className="tool-stage min-w-0 space-y-3">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                        {status.isDetecting ? (
                            <span className="flex items-center gap-2 text-xl font-semibold text-ink">
                                <CircleNotch className="w-3 h-3 animate-spin" weight="bold" />
                                Detecting…
                            </span>
                        ) : faces.length > 0 ? (
                            <span className="text-xl font-semibold text-ink">
                                {faces.length} area{faces.length !== 1 ? 's' : ''} marked
                            </span>
                        ) : (
                            <span className="text-xl font-semibold text-ink">
                                {modelSaved ? 'No faces detected' : 'Manual mode'}
                            </span>
                        )}
                        <span className="text-gray-600">
                            {applyTo === 'selected' && faces.length > 0
                                ? 'Click a face to toggle it, drag to add a missed one'
                                : 'Drag over a missed face to cover it'}
                        </span>
                    </div>
                    <div className="flex min-h-75 items-center justify-center">
                        {status.isDetecting && faces.length === 0 ? (
                            <div className="flex flex-col items-center gap-3 text-gray-600">
                                <CircleNotch className="w-8 h-8 animate-spin text-primary-400" weight="bold" />
                                <span className="text-[0.9375rem]">Detecting faces…</span>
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
                                    className="block h-full w-full"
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
                                            onClick={() => applyTo === 'selected' && toggleFaceSelection(face.id)}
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
                                                    'absolute -top-5 left-0 text-[0.9375rem] font-semibold px-1 rounded leading-none py-0.5',
                                                    isActive ? 'bg-primary-500 text-white' : 'bg-gray-400 text-white',
                                                )}
                                            >
                                                {idx + 1}
                                            </span>
                                            {applyTo === 'selected' && (
                                                <span className="absolute inset-0 flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity">
                                                    {face.selected ? (
                                                        <EyeSlash
                                                            className="w-4 h-4 text-primary-600 drop-shadow-sm"
                                                            weight="bold"
                                                        />
                                                    ) : (
                                                        <Eye
                                                            className="w-4 h-4 text-gray-600 drop-shadow-sm"
                                                            weight="bold"
                                                        />
                                                    )}
                                                </span>
                                            )}
                                        </button>
                                    );
                                })}
                            </div>
                        )}
                    </div>
                    {another}
                </div>

                {/* Controls */}
                <div className="tool-side min-w-0 space-y-5">
                    {/* Effect */}
                    <div className="space-y-5">
                        <EffectControls
                            mode={mode}
                            intensity={intensity}
                            onModeChange={handleModeChange}
                            onIntensityChange={setIntensity}
                        />
                    </div>

                    {/* Apply to */}
                    <div className="space-y-1">
                        <Choices
                            showLegend
                            legend="Apply to"
                            name="anonymize-apply"
                            value={applyTo}
                            options={[
                                { value: 'all', label: 'All faces' },
                                { value: 'selected', label: 'Selected' },
                            ]}
                            onChange={setApplyTo}
                        />
                        {applyTo === 'selected' && faces.length > 0 && (
                            <div className="flex items-center gap-5">
                                <button type="button" onClick={selectAllFaces} className="link-action">
                                    Select all
                                </button>
                                <button type="button" onClick={deselectAllFaces} className="link-action">
                                    Deselect all
                                </button>
                            </div>
                        )}
                    </div>

                    {/* Error */}
                    {status.error && <div className="bg-error-50 p-3 font-medium text-error-600">{status.error}</div>}

                    {/* Download */}
                    <div className="tool-action">
                        <button type="button" onClick={handleDownload} disabled={!canDownload} className="btn-primary">
                            <DownloadSimple className="size-4" weight="bold" />
                            Download PNG
                        </button>
                    </div>
                    <p role="status" className="text-gray-600">
                        {status.isDetecting
                            ? 'Looking for faces…'
                            : canDownload
                              ? 'Check that every face you want to hide is covered.'
                              : faces.length
                                ? 'Select at least one area to cover before downloading.'
                                : 'Drag over a face in the photo to cover it before downloading.'}
                    </p>
                </div>
            </div>
        </div>
    );
}
