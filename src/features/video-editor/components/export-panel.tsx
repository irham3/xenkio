'use client';

import { useEffect, useId, useRef } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { DownloadSimple } from '@phosphor-icons/react/dist/ssr';
import { DownloadRows } from '@/components/tools/download-rows';
import { Progress } from '@/components/ui/progress';
import { save } from '@/lib/batch-download';
import { formatSize } from '../lib/messages';
import { activeCrop, editFrame, hasChanges, outputDimensions, outputDuration, planLossless } from '../lib/plan';
import { formatTime } from '../lib/time';
import type { Edit, ExportState, SourceInfo } from '../types';
import { Chip } from './controls';

function formatTaken(ms: number): string {
    return ms < 1000 ? `${Math.max(1, Math.round(ms))} ms` : `${(ms / 1000).toFixed(1)} s`;
}

interface ExportPanelProps {
    info: SourceInfo;
    edit: Edit;
    state: ExportState;
    onUpdate: (change: (e: Edit) => Edit) => void;
    onExport: () => void;
    onCancel: () => void;
    onRetry: () => void;
}

export function ExportPanel({ info, edit, state, onUpdate, onExport, onCancel, onRetry }: ExportPanelProps) {
    const size = outputDimensions(info, edit);
    const plan = planLossless(info, edit);
    const duration = outputDuration(edit, plan.start ?? edit.start);
    const cropped = activeCrop(info, edit) ?? editFrame(info, edit);
    const short = Math.min(cropped.width, cropped.height);
    const running = state.status === 'running';
    const changed = hasChanges(info, edit);
    const formatId = useId();
    const sizeId = useId();
    const panelRef = useRef<HTMLElement>(null);
    const cancelRef = useRef<HTMLButtonElement>(null);
    const downloadRef = useRef<HTMLButtonElement>(null);

    // The Export button unmounts when an export starts and Cancel when it ends: keep focus in the panel
    useEffect(() => {
        const active = document.activeElement;
        const lost = !active || active === document.body || panelRef.current?.contains(active);
        if (!lost) return;
        if (state.status === 'running') cancelRef.current?.focus();
        if (state.status === 'done') downloadRef.current?.focus();
    }, [state.status]);

    return (
        <section
            ref={panelRef}
            // No box of its own, so the pinned button can stay in view over the whole panel
            className="contents space-y-5"
            aria-labelledby="step-export"
        >
            <h2 id="step-export" className="border-t border-dashed border-gray-300 pt-5 text-xl font-semibold text-ink">
                Export
            </h2>
            <fieldset disabled={running} className="space-y-4">
                <legend className="sr-only">Output</legend>
                <div className="space-y-2" role="group" aria-labelledby={formatId}>
                    <p id={formatId} className="font-medium text-ink">
                        Format
                    </p>
                    <div className="flex flex-wrap gap-2">
                        <Chip active={edit.format === 'mp4'} onClick={() => onUpdate((e) => ({ ...e, format: 'mp4' }))}>
                            MP4
                        </Chip>
                        <Chip
                            active={edit.format === 'webm'}
                            onClick={() => onUpdate((e) => ({ ...e, format: 'webm' }))}
                        >
                            WebM
                        </Chip>
                    </div>
                </div>
                <div className="space-y-2" role="group" aria-labelledby={sizeId}>
                    <p id={sizeId} className="font-medium text-ink">
                        Size
                    </p>
                    <div className="flex flex-wrap gap-2">
                        <Chip active={edit.resize === null} onClick={() => onUpdate((e) => ({ ...e, resize: null }))}>
                            Keep
                        </Chip>
                        <Chip
                            active={edit.resize === 1080}
                            disabled={short <= 1080}
                            onClick={() => onUpdate((e) => ({ ...e, resize: 1080 }))}
                        >
                            1080p
                        </Chip>
                        <Chip
                            active={edit.resize === 720}
                            disabled={short <= 720}
                            onClick={() => onUpdate((e) => ({ ...e, resize: 720 }))}
                        >
                            720p
                        </Chip>
                    </div>
                    {short <= 1080 && (
                        <p className="text-[0.9375rem] text-gray-600">
                            {short <= 720
                                ? 'The frame is already 720p or smaller, so it keeps its size.'
                                : 'The frame is already 1080p or smaller, so only 720p shrinks it.'}
                        </p>
                    )}
                </div>
            </fieldset>

            <dl className="text-[0.9375rem]">
                {[
                    ['Output', `${size.width}×${size.height} · ${edit.format.toUpperCase()}`],
                    ['Length', `${formatTime(info.duration)} → ${formatTime(duration)}`],
                ].map(([label, value]) => (
                    <div
                        key={label}
                        className="flex justify-between gap-3 border-b border-dashed border-gray-300 py-2 last:border-0"
                    >
                        <dt className="text-gray-600">{label}</dt>
                        <dd className="text-right tabular-nums text-ink">{value}</dd>
                    </div>
                ))}
            </dl>

            {state.status === 'running' ? (
                <div className="space-y-3">
                    <div className="flex justify-between text-[0.9375rem]">
                        <span className="text-ink" role="status">
                            Exporting
                        </span>
                        <span className="font-mono tabular-nums text-gray-600" aria-hidden="true">
                            {Math.round(state.progress * 100)}%
                        </span>
                    </div>
                    <Progress
                        value={state.progress * 100}
                        role="progressbar"
                        aria-label="Export progress"
                        aria-valuemin={0}
                        aria-valuemax={100}
                        aria-valuenow={Math.round(state.progress * 100)}
                    />
                    <button ref={cancelRef} type="button" className="btn-secondary w-full" onClick={onCancel}>
                        Cancel
                    </button>
                </div>
            ) : state.status === 'done' ? null : (
                <div className="tool-action">
                    <button
                        type="button"
                        className="btn-primary min-h-12 w-full"
                        onClick={onExport}
                        disabled={!changed}
                    >
                        {plan.start !== null ? 'Export, lossless' : 'Export'}
                    </button>
                </div>
            )}
            {!changed && state.status === 'idle' && (
                <p className="text-[0.9375rem] text-gray-600">
                    Make a change first: cut, crop, rotate, speed, sound or format.
                </p>
            )}

            {/* Only browsers without their own video encoder fall back to the engine. */}
            {(typeof VideoEncoder === 'undefined' || (state.status === 'error' && state.needsEngine)) && (
                <DownloadRows ids={['ffmpeg']} />
            )}

            {state.status === 'error' && (
                <div role="alert" className="space-y-2 text-red-700">
                    <p>{state.message}</p>
                    <button type="button" onClick={onRetry} className="link-action">
                        Try again
                    </button>
                </div>
            )}

            <AnimatePresence initial={false}>
                {state.status === 'done' && (
                    <motion.div
                        key="result"
                        initial={{ opacity: 0, y: 8 }}
                        animate={{ opacity: 1, y: 0 }}
                        exit={{ opacity: 0 }}
                        transition={{ duration: 0.2, ease: [0.16, 1, 0.3, 1] }}
                        className="space-y-4"
                    >
                        <video
                            src={state.url}
                            controls
                            playsInline
                            className="w-full bg-black"
                            aria-label="Exported video"
                        />
                        <p className="text-ink">
                            {formatSize(info.size)} became{' '}
                            <strong className="font-semibold">{formatSize(state.result.blob.size)}</strong>
                        </p>
                        <dl className="text-[0.9375rem]">
                            {[
                                ['Length', `${formatTime(info.duration)} → ${formatTime(state.result.duration)}`],
                                [
                                    'Frame',
                                    `${info.width}×${info.height} → ${state.result.width}×${state.result.height}`,
                                ],
                            ].map(([label, value]) => (
                                <div
                                    key={label}
                                    className="flex justify-between gap-3 border-b border-dashed border-gray-300 py-2 last:border-0"
                                >
                                    <dt className="text-gray-600">{label}</dt>
                                    <dd className="text-right tabular-nums text-ink">{value}</dd>
                                </div>
                            ))}
                        </dl>
                        <p className="text-[0.9375rem] text-gray-600">
                            {state.result.lossless
                                ? `Lossless copy, original quality, in ${formatTaken(state.result.timeTaken)}.`
                                : state.result.engine === 'webcodecs'
                                  ? `Re-encoded on this device's video encoder in ${formatTaken(state.result.timeTaken)}.`
                                  : `Re-encoded with ffmpeg.wasm in ${formatTaken(state.result.timeTaken)}.`}
                            {state.result.note && ` ${state.result.note}`}
                        </p>
                        <button
                            ref={downloadRef}
                            type="button"
                            className="btn-primary min-h-12 w-full"
                            onClick={() => save(state.result.blob, state.result.fileName)}
                        >
                            <DownloadSimple aria-hidden="true" weight="bold" className="size-4" />
                            <span className="min-w-0 break-all">Download {state.result.fileName}</span>
                        </button>
                    </motion.div>
                )}
            </AnimatePresence>

            <p className="sr-only" role="status">
                {state.status === 'done' ? `Export finished, ${formatSize(state.result.blob.size)}` : ''}
            </p>

            <p className="text-[0.9375rem] text-gray-600">
                Uses your browser&apos;s video encoder. A browser without one downloads ffmpeg.wasm (about 32 MB) once.
            </p>
        </section>
    );
}
