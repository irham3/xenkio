'use client';

import { useCallback, useRef, useState } from 'react';
import { motion, useReducedMotion } from 'motion/react';
import { Sparkle } from '@phosphor-icons/react/dist/ssr';
import { CompareView } from '@/components/tools/compare-view';
import { DownloadRows } from '@/components/tools/download-rows';
import { ImageSave } from '@/components/tools/image-save';
import { StepHeading } from '@/components/tools/step-heading';
import { Button } from '@/components/ui/button';
import { Progress } from '@/components/ui/progress';
import { Textarea } from '@/components/ui/textarea';
import { useLeaveGuard } from '@/lib/leave-guard';
import { cn } from '@/lib/utils';
import { FOLLOWS, MAX_DESCRIPTION, SKETCH, SKETCH_DOWNLOAD_ID, STYLES } from '../constants';
import type { FollowId, StyleId } from '../types';
import { useSketchToImage } from '../hooks/use-sketch-to-image';
import { SketchPad } from './sketch-pad';

const OPTION =
    'block cursor-pointer rounded-lg border border-gray-200 p-3 transition-colors hover:border-primary-600/50 has-checked:border-primary has-checked:bg-primary-50 has-focus-visible:ring-2 has-focus-visible:ring-primary has-focus-visible:ring-offset-2';

function Options<T extends string>({
    legend,
    name,
    options,
    value,
    onChange,
    disabled,
    columns,
}: {
    legend: string;
    name: string;
    options: Record<T, { label: string; hint: string }>;
    value: T;
    onChange: (value: T) => void;
    disabled: boolean;
    columns: string;
}) {
    return (
        <fieldset className="space-y-1.5" disabled={disabled}>
            <legend className="text-sm font-medium text-ink">{legend}</legend>
            <div className={cn('grid gap-2', columns)}>
                {(Object.keys(options) as T[]).map((id) => (
                    <label key={id} className={OPTION}>
                        <input
                            type="radio"
                            name={name}
                            className="sr-only"
                            checked={value === id}
                            onChange={() => onChange(id)}
                        />
                        <span className="block text-sm font-medium text-ink">{options[id].label}</span>
                        <span className="mt-0.5 block text-xs text-gray-600">{options[id].hint}</span>
                    </label>
                ))}
            </div>
        </fieldset>
    );
}

export function SketchToImage() {
    const tool = useSketchToImage();
    const { done, pictures, selected } = tool;
    const busy = done !== null;
    const canvasRef = useRef<HTMLCanvasElement>(null);
    const [drawn, setDrawn] = useState(false);
    const onDrawnChange = useCallback((value: boolean) => setDrawn(value), []);
    const reduceMotion = useReducedMotion();
    const picture = pictures[selected];

    useLeaveGuard(busy, tool.cancel);
    useLeaveGuard(tool.unsaved && !busy, undefined, {
        title: 'Leave without downloading?',
        description: 'The pictures made here have not been downloaded yet and will be lost.',
        leave: 'Leave',
        stay: 'Stay',
    });

    const generate = () => {
        if (canvasRef.current) void tool.generate(canvasRef.current);
    };

    return (
        <div className="w-full space-y-6">
            <section className="panel min-w-0 space-y-4 p-4 sm:p-6">
                <StepHeading step={1}>Draw</StepHeading>
                <p className="text-sm text-gray-600">
                    Rough shapes and blocks of colour work best: colour in the sky, the ground and the main subject. Or
                    start from a picture you have the right to use; it stays on this device.
                </p>
                <SketchPad canvasRef={canvasRef} disabled={busy} onDrawnChange={onDrawnChange} />
            </section>

            <section className="panel min-w-0 space-y-5 p-4 sm:p-6">
                <StepHeading step={2}>Describe and choose a style</StepHeading>
                <div className="space-y-1.5">
                    <label htmlFor="sketch-description" className="text-sm font-medium text-ink">
                        What did you draw?
                    </label>
                    <Textarea
                        id="sketch-description"
                        rows={2}
                        maxLength={MAX_DESCRIPTION}
                        placeholder="a red fox sitting on a hill under a starry sky"
                        value={tool.description}
                        disabled={busy}
                        onChange={(event) => tool.setDescription(event.target.value)}
                        onKeyDown={(event) => {
                            if (event.key === 'Enter' && !event.shiftKey) {
                                event.preventDefault();
                                if (drawn && tool.modelReady && !busy) generate();
                            }
                        }}
                    />
                    <p className="text-xs text-gray-600">
                        In English, a few words about the subject and the place. The model reads up to about 60 words.
                    </p>
                </div>
                <Options<StyleId>
                    legend="Style"
                    name="sketch-style"
                    options={STYLES}
                    value={tool.style}
                    onChange={tool.setStyle}
                    disabled={busy}
                    columns="grid-cols-2 sm:grid-cols-3"
                />
                <Options<FollowId>
                    legend="Follow the drawing"
                    name="sketch-follow"
                    options={FOLLOWS}
                    value={tool.follow}
                    onChange={tool.setFollow}
                    disabled={busy}
                    columns="sm:grid-cols-3"
                />
                <p className="text-sm text-gray-600">
                    The model is Stable Diffusion 1.5 Inpainting, a 2.2 GB download that needs WebGPU and a graphics
                    card with about 3 GB free. It shares 2 GB with the Best model of AI Extend Photo. Drawing and adding
                    detail can take several minutes, depending on your device and the shape of the picture. Each run
                    draws a different one. Its{' '}
                    <a
                        className="font-medium text-primary-800 underline underline-offset-2"
                        href={SKETCH.licenceUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                    >
                        CreativeML OpenRAIL-M licence
                    </a>{' '}
                    forbids using it to break the law, harm children, harass or defame people, or make misleading
                    content meant to hurt someone.
                </p>
                <DownloadRows
                    ids={[SKETCH_DOWNLOAD_ID]}
                    compact
                    className="border-t border-dashed border-gray-200 pt-4"
                />

                {busy && (
                    <div
                        className="space-y-2 rounded-lg border border-gray-200 bg-surface p-4"
                        role="status"
                        aria-live="polite"
                    >
                        <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2">
                            <p className="min-w-0 flex-1 text-sm text-ink">
                                {done === 0 ? (
                                    'Loading the model'
                                ) : (
                                    <>
                                        Drawing the picture{' '}
                                        <span className="font-mono text-xs text-gray-600">
                                            {Math.round(done * 100)}%
                                        </span>
                                    </>
                                )}
                            </p>
                            <Button size="sm" variant="outline" className="h-11" onClick={tool.cancel}>
                                Cancel
                            </Button>
                        </div>
                        <Progress
                            value={done * 100}
                            className="h-2"
                            aria-label="Progress"
                            aria-valuemin={0}
                            aria-valuemax={100}
                            aria-valuenow={Math.round(done * 100)}
                        />
                    </div>
                )}
                {tool.error && (
                    <p role="alert" className="text-sm text-red-700">
                        {tool.error}
                    </p>
                )}
                <div className="flex flex-wrap items-center gap-3">
                    <Button className="h-12 px-8" disabled={!drawn || busy || !tool.modelReady} onClick={generate}>
                        <Sparkle weight="bold" aria-hidden />
                        {pictures.length ? 'Make another' : 'Make the picture'}
                    </Button>
                    {!tool.modelReady ? (
                        <p className="text-sm text-gray-600">
                            Download the model above first. It is saved for offline use.
                        </p>
                    ) : (
                        !drawn && <p className="text-sm text-gray-600">Draw something first.</p>
                    )}
                </div>
            </section>

            {picture && (
                <section className="panel space-y-5 p-4 sm:p-6">
                    <StepHeading step={3}>Pick and download</StepHeading>
                    <CompareView
                        before={picture.sketchUrl}
                        after={picture.url}
                        width={picture.canvas.width}
                        height={picture.canvas.height}
                        zoom="fit"
                        beforeAlt="Before: your drawing"
                        afterAlt="After: the picture the model made from it"
                    />
                    {pictures.length > 1 && (
                        <fieldset className="space-y-1.5">
                            <legend className="text-sm font-medium text-ink">Your last pictures</legend>
                            <div className="flex flex-wrap gap-2">
                                {pictures.map((item, index) => (
                                    <motion.label
                                        key={item.url}
                                        initial={reduceMotion ? false : { opacity: 0, y: 4 }}
                                        animate={{ opacity: 1, y: 0 }}
                                        transition={{ duration: 0.2, ease: [0.2, 0, 0, 1] }}
                                        className="block cursor-pointer overflow-hidden rounded-lg border-2 border-transparent has-checked:border-primary has-focus-visible:ring-2 has-focus-visible:ring-primary has-focus-visible:ring-offset-2"
                                    >
                                        <input
                                            type="radio"
                                            name="sketch-picture"
                                            className="sr-only"
                                            checked={selected === index}
                                            onChange={() => tool.setSelected(index)}
                                        />
                                        <span
                                            role="img"
                                            aria-label={`Picture ${pictures.length - index}`}
                                            className="block h-20 bg-cover"
                                            style={{
                                                backgroundImage: `url(${item.url})`,
                                                aspectRatio: `${item.canvas.width} / ${item.canvas.height}`,
                                            }}
                                        />
                                    </motion.label>
                                ))}
                            </div>
                        </fieldset>
                    )}
                    {tool.lineDrawing && (
                        <p className="rounded-lg border border-gray-200 bg-surface p-3 text-sm text-gray-700">
                            Your drawing is mostly lines on white paper. The model follows colour far better than lines:
                            fill the main areas with the paint bucket, such as the sky, the ground and the subject, for
                            a picture that keeps your shapes.
                        </p>
                    )}
                    <p className="text-sm text-gray-600">
                        The picture is made up by a model and comes out at {picture.canvas.width} ×{' '}
                        {picture.canvas.height} pixels; the Image Upscaler can enlarge it. Say it was AI-made where that
                        matters.
                    </p>
                    <ImageSave name="sketch" disabled={busy} exportImage={tool.exportImage} onSaved={tool.markSaved} />
                </section>
            )}
        </div>
    );
}
