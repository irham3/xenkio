'use client';

import { useCallback, useEffect, useMemo, useState } from 'react';
import { useDropzone } from 'react-dropzone';
import { motion, useReducedMotion } from 'motion/react';
import { ClipboardText, CopySimple, DownloadSimple, UploadSimple } from '@phosphor-icons/react/dist/ssr';
import { toast } from 'sonner';
import { DriveLinkImport } from '@/components/shared';
import { StepHeading } from '@/components/tools/step-heading';
import { Button } from '@/components/ui/button';
import { useWindowDrop } from '@/features/redact-pdf/hooks/use-window-drop';
import { save } from '@/lib/batch-download';
import { cn } from '@/lib/utils';
import { DEFAULT_SETTINGS, SIZES } from '../constants';
import { useScreenshot } from '../hooks/use-screenshot';
import { encode } from '../lib/export';
import { layoutScene } from '../lib/layout';
import type { Scene } from '../lib/render';
import type { Settings } from '../types';
import { Preview } from './preview';
import { RedactPanel } from './redact-panel';
import { StylePanel } from './style-panel';

const isImage = (file: File) => file.type.startsWith('image/') || /\.(avif|bmp|gif|jpe?g|png|webp)$/i.test(file.name);
const extension = { 'image/png': 'png', 'image/webp': 'webp', 'image/jpeg': 'jpg' } as const;

export function ScreenshotBeautifier() {
    const screenshot = useScreenshot();
    const { shot, redacted, boxes, load, addBox, updateBox, removeBox } = screenshot;
    const [settings, setSettings] = useState<Settings>(DEFAULT_SETTINGS);
    const [backgroundImage, setBackgroundImage] = useState<ImageBitmap | null>(null);
    const [drawing, setDrawing] = useState(false);
    const [saving, setSaving] = useState(false);
    const [font, setFont] = useState('sans-serif');
    const reduceMotion = useReducedMotion();

    const add = useCallback(
        (files: File[]) => {
            const image = files.find(isImage);
            if (!image) {
                toast.error('Choose a picture: PNG, JPEG, WebP, AVIF, GIF or BMP.');
                return;
            }
            setFont(getComputedStyle(document.body).fontFamily);
            setDrawing(false);
            if (files.length > 1) toast.info('One screenshot at a time. The first picture was opened.');
            void load(image);
        },
        [load],
    );

    const dragging = useWindowDrop(add, true);
    const { getRootProps, getInputProps } = useDropzone({
        // Rejected files are passed on too, so a wrong file gets the same message as a dropped one.
        onDrop: (files, rejected) => add([...files, ...rejected.map(({ file }) => file)]),
        noDrag: true,
        multiple: true,
        accept: { 'image/*': [] },
    });

    useEffect(() => {
        const paste = (event: ClipboardEvent) => {
            const files = [...(event.clipboardData?.files ?? [])].filter(isImage);
            if (files.length === 0) return;
            event.preventDefault();
            add(files);
        };
        window.addEventListener('paste', paste);
        return () => window.removeEventListener('paste', paste);
    }, [add]);

    const pasteFromClipboard = async () => {
        try {
            for (const item of await navigator.clipboard.read()) {
                const type = item.types.find((name) => name.startsWith('image/'));
                if (type) {
                    add([new File([await item.getType(type)], 'screenshot.png', { type })]);
                    return;
                }
            }
            toast.error('There is no picture on the clipboard. Take a screenshot to the clipboard first.');
        } catch {
            toast.error('The browser did not allow reading the clipboard. Press Ctrl+V or ⌘V instead.');
        }
    };

    const chooseBackground = async (file: File) => {
        try {
            const bitmap = await createImageBitmap(file);
            setBackgroundImage((previous) => {
                previous?.close();
                return bitmap;
            });
            setSettings((current) => ({ ...current, background: { kind: 'image' } }));
        } catch {
            toast.error(`${file.name} could not be opened. Choose a PNG, JPEG or WebP picture.`);
        }
    };

    const scene = useMemo<Scene | null>(
        () =>
            redacted && {
                image: redacted,
                background: backgroundImage,
                settings,
                font,
                layout: layoutScene(redacted.width, redacted.height, settings.frame, settings.size, settings.padding),
            },
        [redacted, backgroundImage, settings, font],
    );

    const visible = boxes.filter((box) => !box.on).length;
    const scanning = screenshot.scan.status === 'running';

    const download = async () => {
        if (!scene || !shot) return;
        setSaving(true);
        try {
            const blob = await encode(scene, settings.format, settings.quality);
            save(blob, `${shot.name}-beautified.${extension[settings.format]}`);
        } catch (error) {
            toast.error(error instanceof Error ? error.message : 'The picture could not be saved. Try 1× size.');
        } finally {
            setSaving(false);
        }
    };

    const copy = async () => {
        if (!scene) return;
        // The clipboard hides why a promise failed, so keep the reason.
        let reason = 'This browser would not copy the picture. Use Download instead.';
        const picture = encode(scene, 'image/png', 1).catch((error: Error) => {
            reason = error.message;
            throw error;
        });
        try {
            // The promise is handed over unresolved: Safari only allows a write during the click.
            await navigator.clipboard.write([new ClipboardItem({ 'image/png': picture })]);
            toast.success('Picture copied.');
        } catch {
            toast.error(reason);
        }
    };

    const addCentredBox = () => {
        if (!shot) return;
        const { width, height } = shot.canvas;
        const rect = { x: width * 0.35, y: height * 0.45, width: width * 0.3, height: height * 0.1 };
        const id = addBox(rect);
        requestAnimationFrame(() => document.getElementById(`box-${id}`)?.focus());
    };

    const scale = settings.double ? 2 : 1;
    const sizeName = SIZES.find((size) => size.id === settings.size)?.label;

    return (
        <div className="w-full space-y-6">
            <section className="space-y-4" aria-labelledby="beautifier-add">
                {shot && (
                    <StepHeading step={1} className="scroll-mt-24">
                        <span id="beautifier-add">Screenshot</span>
                    </StepHeading>
                )}
                <div
                    {...getRootProps({ 'aria-label': 'Choose a screenshot' })}
                    className={cn(
                        'dropzone flex cursor-pointer flex-col items-center justify-center gap-2 text-center',
                        shot ? 'p-5' : 'px-6 py-14 sm:py-20',
                        dragging && 'border-primary bg-primary-50',
                    )}
                >
                    <input {...getInputProps()} />
                    {!shot && <UploadSimple className="size-8 text-brand" weight="bold" aria-hidden />}
                    <p className="text-base font-medium text-ink">
                        {dragging
                            ? 'Drop to use this picture'
                            : shot
                              ? 'Paste, drop or choose another screenshot'
                              : 'Paste a screenshot with Ctrl+V or ⌘V, drop it, or click to choose'}
                    </p>
                    {!shot && (
                        <p className="text-sm text-gray-600">
                            PNG, JPEG or WebP. It is read and edited on this device, never uploaded
                        </p>
                    )}
                </div>
                <div className="flex flex-wrap items-center gap-2">
                    <Button variant="outline" size="sm" className="h-11" onClick={() => void pasteFromClipboard()}>
                        <ClipboardText className="mr-1.5 size-4" weight="bold" aria-hidden />
                        Paste from clipboard
                    </Button>
                    {shot && (
                        <Button
                            variant="ghost"
                            size="sm"
                            className="h-11"
                            onClick={() => {
                                setDrawing(false);
                                screenshot.clear();
                            }}
                        >
                            Remove
                        </Button>
                    )}
                </div>
                <DriveLinkImport onFile={(file) => add([file])} />
            </section>

            {shot && !scene && (
                <p role="alert" className="panel p-5 text-sm text-ink">
                    This browser does not have the memory to hide details in a picture this large. Remove it and use a
                    smaller one, or open it in a desktop browser.
                </p>
            )}

            {shot && scene && (
                <motion.div
                    initial={reduceMotion ? false : { opacity: 0, y: 8 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ duration: 0.2, ease: 'easeOut' }}
                    className="grid grid-cols-1 gap-6 lg:grid-cols-3"
                >
                    <section
                        className="h-fit space-y-4 lg:sticky lg:top-24 lg:col-span-2"
                        aria-labelledby="beautifier-preview"
                    >
                        <StepHeading step={2}>
                            <span id="beautifier-preview">Preview and download</span>
                        </StepHeading>
                        <div className="panel space-y-4 p-4 sm:p-5">
                            <Preview
                                scene={scene}
                                boxes={boxes}
                                drawing={drawing}
                                onDraw={addBox}
                                onChange={updateBox}
                                onRemove={removeBox}
                            />
                            {(visible > 0 || scanning) && (
                                <div className="flex flex-wrap items-center justify-between gap-3 border-t border-dashed border-gray-200 pt-3">
                                    <p className="text-sm text-ink" role="status">
                                        {visible > 0
                                            ? `${visible} found ${visible === 1 ? 'item is' : 'items are'} still visible.`
                                            : 'Still checking for private text. Wait before you share it.'}
                                    </p>
                                    {visible > 0 && (
                                        <Button
                                            variant="outline"
                                            size="sm"
                                            className="h-11"
                                            onClick={screenshot.hideAll}
                                        >
                                            Hide all
                                        </Button>
                                    )}
                                </div>
                            )}
                            <div className="flex flex-wrap items-center justify-between gap-3">
                                <p className="font-mono text-xs text-gray-600">
                                    {Math.round(scene.layout.width * scale)} × {Math.round(scene.layout.height * scale)}{' '}
                                    px<span className="sr-only">, {sizeName}</span>
                                </p>
                                <div className="flex flex-wrap gap-2">
                                    <Button variant="outline" onClick={() => void copy()}>
                                        <CopySimple className="mr-1.5 size-4" weight="bold" aria-hidden />
                                        Copy
                                    </Button>
                                    <Button onClick={() => void download()} disabled={saving}>
                                        <DownloadSimple className="mr-1.5 size-4" weight="bold" aria-hidden />
                                        {saving ? 'Saving…' : 'Download'}
                                    </Button>
                                </div>
                            </div>
                        </div>
                    </section>

                    <div className="space-y-6">
                        <section className="panel space-y-4 p-5 sm:p-6">
                            <StepHeading step={3}>Hide private details</StepHeading>
                            <RedactPanel
                                boxes={boxes}
                                scan={screenshot.scan}
                                style={screenshot.style}
                                drawing={drawing}
                                onStyle={screenshot.setStyle}
                                onDrawing={setDrawing}
                                onAdd={addCentredBox}
                                onChange={updateBox}
                                onRemove={removeBox}
                                onCancel={screenshot.cancelScan}
                                onRescan={screenshot.rescan}
                            />
                        </section>
                        <section className="panel space-y-4 p-5 sm:p-6">
                            <StepHeading step={4}>Style</StepHeading>
                            <StylePanel
                                settings={settings}
                                hasBackgroundImage={backgroundImage !== null}
                                onChange={(change) => setSettings((current) => ({ ...current, ...change }))}
                                onBackgroundImage={(file) => void chooseBackground(file)}
                                onReset={() => setSettings(DEFAULT_SETTINGS)}
                            />
                        </section>
                    </div>
                </motion.div>
            )}
        </div>
    );
}
