'use client';

import { AddFiles, StartSheet } from '@/components/tools/start-sheet';
import { ScreenshotBeautifierScene } from './screenshot-beautifier-scene';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useDropzone } from '@/lib/file-drop';
import { motion, useReducedMotion } from 'motion/react';
import {
    ArrowClockwise,
    ArrowCounterClockwise,
    ClipboardText,
    CopySimple,
    DownloadSimple,
} from '@phosphor-icons/react/dist/ssr';
import { toast } from 'sonner';
import { useWindowDrop } from '@/hooks/use-window-drop';
import { downloadAll, save } from '@/lib/batch-download';
import { DEFAULT_SETTINGS, SIZES } from '../constants';
import { useScreenshots } from '../hooks/use-screenshots';
import { applyBoxes } from '../lib/apply';
import { encode } from '../lib/export';
import { layoutScene } from '../lib/layout';
import type { Scene } from '../lib/render';
import type { Settings } from '../types';
import { Preview } from './preview';
import { RedactPanel } from './redact-panel';
import { ShotList } from './shot-list';
import { StylePanel } from './style-panel';

const isImage = (file: File) => file.type.startsWith('image/') || /\.(avif|bmp|gif|jpe?g|png|webp)$/i.test(file.name);
const extension = { 'image/png': 'png', 'image/webp': 'webp', 'image/jpeg': 'jpg' } as const;

export function ScreenshotBeautifier() {
    const screenshots = useScreenshots();
    const { items, selected, redacted, load, addBox } = screenshots;
    const boxes = selected?.history.boxes ?? [];
    const [activeBox, setActiveBox] = useState<string | null>(null);
    const [settings, setSettings] = useState<Settings>(DEFAULT_SETTINGS);
    const [backgroundImage, setBackgroundImage] = useState<ImageBitmap | null>(null);
    const [drawing, setDrawing] = useState(false);
    const [busy, setBusy] = useState(false);
    const [font, setFont] = useState('sans-serif');
    const reduceMotion = useReducedMotion();

    const add = useCallback(
        (files: File[]) => {
            const images = files.filter(isImage);
            if (images.length < files.length || files.length === 0)
                toast.error('Only pictures can be added: PNG, JPEG, WebP, AVIF, GIF or BMP.');
            if (images.length === 0) return;
            setFont(getComputedStyle(document.body).fontFamily);
            setDrawing(false);
            void load(images);
        },
        [load],
    );

    const dragging = useWindowDrop(add, true);
    const dropzone = useDropzone({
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

    const sceneFor = useCallback(
        (image: HTMLCanvasElement): Scene => ({
            image,
            background: backgroundImage,
            settings,
            font,
            layout: layoutScene(image.width, image.height, settings.frame, settings.size, settings.padding),
        }),
        [backgroundImage, settings, font],
    );
    const scene = useMemo(() => redacted && sceneFor(redacted), [redacted, sceneFor]);

    // Ctrl or ⌘ with Z undoes a box change; with Shift, or Y, redoes it.
    const history = useRef(screenshots);
    useEffect(() => {
        history.current = screenshots;
    });
    useEffect(() => {
        const keys = (event: KeyboardEvent) => {
            const key = event.key.toLowerCase();
            if (!(event.ctrlKey || event.metaKey) || (key !== 'z' && key !== 'y')) return;
            if (event.target instanceof HTMLElement && event.target.closest('input[type=text], input:not([type])'))
                return;
            event.preventDefault();
            if (key === 'y' || event.shiftKey) history.current.redo();
            else history.current.undo();
        };
        window.addEventListener('keydown', keys);
        return () => window.removeEventListener('keydown', keys);
    }, []);

    const visible = items.reduce((sum, item) => sum + item.history.boxes.filter((box) => !box.on).length, 0);
    const scanning = items.some((item) => item.scan.status === 'running' || item.scan.status === 'queued');
    const many = items.length > 1;
    const fileName = (name: string) => `${name}-beautified.${extension[settings.format]}`;

    const saving = async (work: () => Promise<void>) => {
        setBusy(true);
        try {
            await work();
        } catch (error) {
            toast.error(error instanceof Error ? error.message : 'The picture could not be saved. Try 1× size.');
        } finally {
            setBusy(false);
        }
    };

    const download = () =>
        saving(async () => {
            if (scene && selected)
                save(await encode(scene, settings.format, settings.quality), fileName(selected.name));
        });

    const downloadEvery = () =>
        saving(async () => {
            const files: { name: string; blob: Blob }[] = [];
            // One at a time: each needs a full-size canvas.
            for (const item of items) {
                const image = applyBoxes(item.canvas, item.history.boxes, screenshots.style);
                const blob = await encode(sceneFor(image), settings.format, settings.quality);
                files.push({ name: fileName(item.name), blob });
            }
            await downloadAll(files, 'screenshots.zip');
        });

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
        if (!selected) return;
        const { width, height } = selected.canvas;
        const rect = { x: width * 0.35, y: height * 0.45, width: width * 0.3, height: height * 0.1 };
        const id = addBox(rect);
        // The box is on the page after the next paint.
        requestAnimationFrame(() => requestAnimationFrame(() => document.getElementById(`box-${id}`)?.focus()));
    };

    const scale = settings.double ? 2 : 1;
    const sizeName = SIZES.find((size) => size.id === settings.size)?.label;

    const dragProps = { ...dropzone, isDragActive: dragging };

    if (!selected) {
        return (
            <StartSheet
                dropzone={dragProps}
                title="Drop a screenshot here"
                hint="Or paste it with Ctrl+V or ⌘V. PNG, JPEG or WebP, never uploaded"
                action="Choose a screenshot"
                scene={<ScreenshotBeautifierScene />}
                onFiles={add}
            >
                <button type="button" className="link-action" onClick={() => void pasteFromClipboard()}>
                    Paste from clipboard
                </button>
            </StartSheet>
        );
    }

    const more = (
        <div className="space-y-4">
            {many && (
                <ShotList
                    items={items}
                    selectedId={selected.id}
                    onSelect={screenshots.select}
                    onRemove={screenshots.remove}
                />
            )}
            <div className="flex flex-wrap items-center gap-x-5 gap-y-2">
                <AddFiles dropzone={dragProps} label="Add more screenshots" />
                <button type="button" className="link-action" onClick={() => void pasteFromClipboard()}>
                    <ClipboardText className="size-4" weight="bold" aria-hidden />
                    Paste from clipboard
                </button>
            </div>
        </div>
    );

    if (!scene) {
        return (
            <div className="space-y-5">
                <p role="alert" className="text-ink">
                    This browser does not have the memory to hide details in a picture this large. Remove it and use a
                    smaller one, or open it in a desktop browser.
                </p>
                {more}
            </div>
        );
    }

    return (
        <motion.div
            initial={reduceMotion ? false : { opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.2, ease: 'easeOut' }}
            className="grid items-start gap-x-10 gap-y-8 min-[54rem]:grid-cols-[minmax(0,1fr)_19rem]"
        >
            <section className="tool-stage min-w-0 space-y-4" aria-label="Preview and download">
                <Preview
                    scene={scene}
                    boxes={boxes}
                    drawing={drawing}
                    onDraw={addBox}
                    onChange={screenshots.updateBox}
                    onRemove={screenshots.removeBox}
                    onDragStart={screenshots.beginDrag}
                    onDrag={screenshots.dragBox}
                    active={activeBox}
                    onActive={setActiveBox}
                />
                <div className="flex flex-wrap items-center gap-x-5 gap-y-2">
                    <button
                        type="button"
                        className="link-action"
                        onClick={screenshots.undo}
                        disabled={selected.history.past.length === 0}
                    >
                        <ArrowCounterClockwise className="size-4" weight="bold" aria-hidden />
                        Undo
                    </button>
                    <button
                        type="button"
                        className="link-action"
                        onClick={screenshots.redo}
                        disabled={selected.history.future.length === 0}
                    >
                        <ArrowClockwise className="size-4" weight="bold" aria-hidden />
                        Redo
                    </button>
                    <p className="ml-auto text-gray-600 tabular-nums">
                        {Math.round(scene.layout.width * scale)} × {Math.round(scene.layout.height * scale)} px
                        <span className="sr-only">, {sizeName}</span>
                    </p>
                </div>
                {(visible > 0 || scanning) && (
                    <div className="flex flex-wrap items-center justify-between gap-3 border-t border-dashed border-gray-300 pt-3">
                        <p className="font-medium text-ink" role="status">
                            {visible > 0
                                ? `${visible} found ${visible === 1 ? 'item is' : 'items are'} still visible${many ? ' across your screenshots' : ''}.`
                                : 'Still checking for private text. Wait before you share it.'}
                        </p>
                        {visible > 0 && (
                            <button type="button" className="btn-secondary" onClick={screenshots.hideAll}>
                                Hide all
                            </button>
                        )}
                    </div>
                )}
                <div className="tool-action flex flex-wrap items-center gap-3">
                    {many && (
                        <button
                            type="button"
                            className="btn-primary"
                            onClick={() => void downloadEvery()}
                            disabled={busy}
                        >
                            <DownloadSimple className="size-4" weight="bold" aria-hidden />
                            {busy ? 'Saving…' : `Download all ${items.length} (ZIP)`}
                        </button>
                    )}
                    <button
                        type="button"
                        className={many ? 'btn-secondary' : 'btn-primary'}
                        onClick={() => void download()}
                        disabled={busy}
                    >
                        <DownloadSimple className="size-4" weight="bold" aria-hidden />
                        {busy && !many ? 'Saving…' : 'Download'}
                    </button>
                    <button type="button" className="btn-secondary" onClick={() => void copy()}>
                        <CopySimple className="size-4" weight="bold" aria-hidden />
                        Copy
                    </button>
                </div>
                <div className="border-t border-dashed border-gray-300 pt-4">{more}</div>
            </section>

            <div className="tool-side min-w-0 space-y-6">
                <section className="space-y-4">
                    <h2 className="text-xl font-semibold text-ink">Hide private details</h2>
                    <RedactPanel
                        boxes={boxes}
                        scan={selected.scan}
                        style={screenshots.style}
                        drawing={drawing}
                        onStyle={screenshots.setStyle}
                        onDrawing={setDrawing}
                        onAdd={addCentredBox}
                        onChange={screenshots.updateBox}
                        onRemove={screenshots.removeBox}
                        onCancel={screenshots.cancelScans}
                        onRescan={screenshots.rescan}
                        active={activeBox}
                        onActive={setActiveBox}
                    />
                </section>
                <section className="space-y-4 border-t border-dashed border-gray-300 pt-5">
                    <h2 className="text-xl font-semibold text-ink">Style</h2>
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
    );
}
