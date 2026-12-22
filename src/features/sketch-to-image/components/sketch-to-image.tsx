'use client';

import { useCallback, useId, useRef, useState } from 'react';
import { motion, useReducedMotion } from 'motion/react';
import { CompareView } from '@/components/tools/compare-view';
import { DownloadRows } from '@/components/tools/download-rows';
import { ImageSave } from '@/components/tools/image-save';
import { Choices, ErrorSlip } from '@/components/tools/spread';
import { Progress } from '@/components/ui/progress';
import { useLeaveGuard } from '@/lib/leave-guard';
import { FOLLOWS, MAX_DESCRIPTION, SKETCH, SKETCH_DOWNLOAD_ID, STYLES } from '../constants';
import type { FollowId, StyleId } from '../types';
import { useSketchToImage } from '../hooks/use-sketch-to-image';
import { SketchPad } from './sketch-pad';

function Options<T extends string>({
    legend,
    options,
    value,
    onChange,
    disabled,
}: {
    legend: string;
    options: Record<T, { label: string; hint: string }>;
    value: T;
    onChange: (value: T) => void;
    disabled: boolean;
}) {
    const name = useId();
    return (
        <fieldset disabled={disabled}>
            <Choices
                legend={legend}
                showLegend
                name={name}
                value={value}
                options={(Object.keys(options) as T[]).map((id) => ({ value: id, label: options[id].label }))}
                onChange={onChange}
            />
            <p className="text-gray-600">{options[value].hint}</p>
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
    const pictureName = useId();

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
        <div className="space-y-6">
            <div className="grid items-start gap-6 min-[54rem]:grid-cols-[3fr_2fr]">
                <section className="min-w-0 space-y-3">
                    <SketchPad canvasRef={canvasRef} disabled={busy} onDrawnChange={onDrawnChange} />
                    <p className="text-gray-600">
                        Rough shapes and blocks of colour work best: colour in the sky, the ground and the main subject.
                        Or start from a picture you have the right to use; it stays on this device
                    </p>
                </section>

                <section className="min-w-0 space-y-4">
                    <div className="space-y-1">
                        <label htmlFor="sketch-description" className="text-ink">
                            What did you draw?
                        </label>
                        <textarea
                            id="sketch-description"
                            rows={2}
                            maxLength={MAX_DESCRIPTION}
                            placeholder="a red fox sitting on a hill under a starry sky"
                            value={tool.description}
                            disabled={busy}
                            className="field resize-y"
                            onChange={(event) => tool.setDescription(event.target.value)}
                            onKeyDown={(event) => {
                                if (event.key === 'Enter' && !event.shiftKey) {
                                    event.preventDefault();
                                    if (drawn && tool.modelReady && !busy) generate();
                                }
                            }}
                        />
                        <p className="text-gray-600">
                            In English, a few words about the subject and the place. The model reads up to about 60
                            words
                        </p>
                    </div>
                    <Options<StyleId>
                        legend="Style"
                        options={STYLES}
                        value={tool.style}
                        onChange={tool.setStyle}
                        disabled={busy}
                    />
                    <Options<FollowId>
                        legend="Follow the drawing"
                        options={FOLLOWS}
                        value={tool.follow}
                        onChange={tool.setFollow}
                        disabled={busy}
                    />
                    <DownloadRows
                        ids={[SKETCH_DOWNLOAD_ID]}
                        compact
                        className="border-t border-dashed border-gray-300 pt-4"
                    />

                    {busy && (
                        <div className="space-y-2" role="status" aria-live="polite">
                            <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2">
                                <p className="min-w-0 flex-1 text-ink">
                                    {done === 0 ? (
                                        'Loading the model'
                                    ) : (
                                        <>
                                            Drawing the picture{' '}
                                            <span className="font-mono text-[0.9375rem] text-gray-600">
                                                {Math.round(done * 100)}%
                                            </span>
                                        </>
                                    )}
                                </p>
                                <button type="button" className="link-action" onClick={tool.cancel}>
                                    Cancel
                                </button>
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
                    {tool.error && <ErrorSlip>{tool.error}</ErrorSlip>}
                    <div className="flex flex-wrap items-center gap-3">
                        <button
                            type="button"
                            className="btn-primary"
                            disabled={!drawn || busy || !tool.modelReady}
                            onClick={generate}
                        >
                            {pictures.length ? 'Make another' : 'Make the picture'}
                        </button>
                        {!tool.modelReady ? (
                            <p className="text-gray-600">Download the model above first. It is saved for offline use</p>
                        ) : (
                            !drawn && <p className="text-gray-600">Draw something first</p>
                        )}
                    </div>
                    <p className="text-gray-600">
                        The model is Stable Diffusion 1.5 Inpainting, a 2.2 GB download that needs WebGPU and a graphics
                        card with about 3 GB free. It shares 2 GB with the Best model of AI Extend Photo. Drawing and
                        adding detail can take several minutes, depending on your device and the shape of the picture.
                        Each run draws a different one. Its{' '}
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
                </section>
            </div>

            {picture && (
                <section className="space-y-4 border-t border-dashed border-gray-300 pt-5">
                    <h2 className="text-xl font-semibold text-ink">Pick and download</h2>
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
                            <legend className="text-ink">Your last pictures</legend>
                            <div className="flex flex-wrap gap-2">
                                {pictures.map((item, index) => (
                                    <motion.label
                                        key={item.url}
                                        initial={reduceMotion ? false : { opacity: 0, y: 4 }}
                                        animate={{ opacity: 1, y: 0 }}
                                        transition={{ duration: 0.2, ease: [0.2, 0, 0, 1] }}
                                        className="block cursor-pointer overflow-hidden border-2 border-transparent has-checked:border-ink has-focus-visible:ring-2 has-focus-visible:ring-primary has-focus-visible:ring-offset-2"
                                    >
                                        <input
                                            type="radio"
                                            name={pictureName}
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
                        <p className="text-ink">
                            Your drawing is mostly lines on white paper. The model follows colour far better than lines:
                            fill the main areas with the paint bucket, such as the sky, the ground and the subject, for
                            a picture that keeps your shapes.
                        </p>
                    )}
                    <p className="text-gray-600">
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
