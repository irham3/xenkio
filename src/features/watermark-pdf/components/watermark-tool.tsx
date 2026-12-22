'use client';

import { useCallback, useMemo, useRef, useState } from 'react';
import { PDFDocument } from 'pdf-lib';
import { Button } from '@/components/ui/button';
import {
    ChoiceGroup,
    ColorField,
    MoreSettings,
    SettingGroup,
    SliderField,
    SpotPicker,
    SwitchField,
    TextField,
} from '@/features/pdf-overlay/components/controls';
import { OverlayWorkspace } from '@/features/pdf-overlay/components/overlay-workspace';
import { WatermarkScene } from '@/features/pdf-overlay/components/watermark-scene';
import { unsupportedCharacters, type FontChoice, type Layer } from '@/features/pdf-overlay/lib/draw';
import type { Anchor } from '@/features/pdf-overlay/lib/geometry';
import { baseName } from '@/features/pdf-overlay/lib/labels';
import { RANGE_HINT, parsePageRange, selectedPages } from '@/features/pdf-overlay/lib/page-range';
import type { StampResult } from '@/features/pdf-overlay/lib/stamp';
import { formatSize } from '@/features/merge-pdf/lib/pdf-utils';
import {
    DEFAULT_SETTINGS,
    hasContent,
    watermarkStamper,
    type WatermarkImage,
    type WatermarkSettings,
} from '../lib/plan';

const ALL_SPOTS: Anchor[] = [
    'top-left',
    'top-center',
    'top-right',
    'middle-left',
    'middle-center',
    'middle-right',
    'bottom-left',
    'bottom-center',
    'bottom-right',
];

const FONTS: { value: FontChoice; label: string }[] = [
    { value: 'sans', label: 'Sans' },
    { value: 'serif', label: 'Serif' },
    { value: 'mono', label: 'Mono' },
];

const IMAGE_ACCEPT = { 'image/png': ['.png'], 'image/jpeg': ['.jpg', '.jpeg'] };

const outputName = (file: File) => `${baseName(file.name)}-watermarked.pdf`;
const describeResult = ({ pageCount, stampedPages }: StampResult) =>
    stampedPages === pageCount
        ? `All ${pageCount} ${pageCount === 1 ? 'page' : 'pages'} done`
        : `${stampedPages} of ${pageCount} pages done`;

function imageType(file: File): WatermarkImage['type'] | null {
    const name = file.name.toLowerCase();
    if (file.type === 'image/png' || name.endsWith('.png')) return 'png';
    if (file.type === 'image/jpeg' || /\.jpe?g$/.test(name)) return 'jpg';
    return null;
}

/** Reads a PNG or JPG and checks that pdf-lib can embed it, so a bad image fails here and not per PDF. */
async function readImage(file: File): Promise<WatermarkImage> {
    const type = imageType(file);
    if (!type) throw new Error('Use a PNG or JPG image for the watermark.');
    const bytes = new Uint8Array(await file.arrayBuffer());
    try {
        const probe = await PDFDocument.create();
        const image = type === 'png' ? await probe.embedPng(bytes) : await probe.embedJpg(bytes);
        return { name: file.name, bytes, type, width: image.width, height: image.height };
    } catch {
        throw new Error('This image could not be read. Save it again as PNG or JPG, then choose it once more.');
    }
}

function problemWith(settings: WatermarkSettings): string | null {
    const range = parsePageRange(settings.pages);
    if (!range.ok) return `Pages to watermark: ${range.error}.`;
    if (settings.mode === 'image' && !settings.image) return 'Choose a PNG or JPG image for the watermark.';
    if (!hasContent(settings)) return 'Type the watermark text.';
    if (settings.mode === 'text') {
        const missing = unsupportedCharacters(settings.text);
        if (missing.length) {
            return `The built-in PDF fonts cover Latin letters only. Remove ${missing.slice(0, 6).join(' ')} to continue.`;
        }
    }
    return null;
}

export function WatermarkTool() {
    const [settings, setSettings] = useState<WatermarkSettings>(DEFAULT_SETTINGS);
    const [imageError, setImageError] = useState<string | null>(null);
    const imageInput = useRef<HTMLInputElement>(null);
    const update = useCallback((patch: Partial<WatermarkSettings>) => setSettings((old) => ({ ...old, ...patch })), []);

    const chooseImage = useCallback(
        async (files: File[]) => {
            const [file] = files;
            if (!file) return;
            try {
                const image = await readImage(file);
                setImageError(null);
                update({ image, mode: 'image' });
            } catch (error) {
                setImageError(error instanceof Error ? error.message : 'This image could not be read.');
                update({ mode: 'image' });
            }
        },
        [update],
    );

    const problem = problemWith(settings);
    const prepare = useMemo(() => (problem ? null : watermarkStamper(settings)), [settings, problem]);
    const range = useMemo(() => parsePageRange(settings.pages), [settings.pages]);
    const pagesFor = useCallback(
        (pageCount: number) => (range.ok ? selectedPages(range.runs, pageCount) : []),
        [range],
    );
    const changed = (Object.keys(DEFAULT_SETTINGS) as (keyof WatermarkSettings)[]).some(
        (key) => key !== 'image' && settings[key] !== DEFAULT_SETTINGS[key],
    );
    const single = settings.layout === 'single';

    return (
        <OverlayWorkspace
            scene={<WatermarkScene />}
            prepare={prepare}
            problem={problem}
            pagesFor={pagesFor}
            settingsTitle="Set the watermark"
            onReset={changed ? () => setSettings({ ...DEFAULT_SETTINGS, image: settings.image }) : undefined}
            outputName={outputName}
            zipName="watermarked-pdfs.zip"
            describeResult={describeResult}
            extraAccept={IMAGE_ACCEPT}
            onExtraFiles={chooseImage}
            settings={
                <div className="space-y-5">
                    <SettingGroup>
                        <ChoiceGroup
                            legend="Watermark"
                            value={settings.mode}
                            options={[
                                { value: 'text', label: 'Text' },
                                { value: 'image', label: 'Image' },
                            ]}
                            onChange={(mode) => update({ mode })}
                        />
                        {settings.mode === 'text' ? (
                            <>
                                <TextField
                                    label="Text"
                                    value={settings.text}
                                    maxLength={120}
                                    onChange={(text) => update({ text })}
                                />
                                <SliderField
                                    label="Size"
                                    value={settings.size}
                                    display={`${settings.size}\u00A0pt`}
                                    min={8}
                                    max={200}
                                    onChange={(size) => update({ size })}
                                />
                                <ColorField
                                    label="Colour"
                                    value={settings.color}
                                    onChange={(color) => update({ color })}
                                />
                            </>
                        ) : (
                            <>
                                <div className="flex items-center gap-3">
                                    <p className="min-w-0 flex-1 text-sm text-gray-700">
                                        {settings.image ? (
                                            <>
                                                <span
                                                    className="block truncate font-medium text-ink"
                                                    title={settings.image.name}
                                                >
                                                    {settings.image.name}
                                                </span>
                                                <span className="font-mono text-xs text-gray-600">
                                                    {settings.image.width} × {settings.image.height} px,{' '}
                                                    {formatSize(settings.image.bytes.length)}
                                                </span>
                                            </>
                                        ) : (
                                            'PNG keeps a transparent background. You can also drop the image on the page.'
                                        )}
                                    </p>
                                </div>
                                <input
                                    ref={imageInput}
                                    type="file"
                                    accept="image/png,image/jpeg"
                                    className="sr-only"
                                    tabIndex={-1}
                                    aria-hidden="true"
                                    onChange={(event) => {
                                        void chooseImage([...(event.target.files ?? [])]);
                                        event.target.value = '';
                                    }}
                                />
                                <Button
                                    type="button"
                                    variant="outline"
                                    className="w-full"
                                    onClick={() => imageInput.current?.click()}
                                >
                                    {settings.image ? 'Choose another image' : 'Choose image'}
                                </Button>
                                {imageError && (
                                    <p role="alert" className="text-sm text-error-600">
                                        {imageError}
                                    </p>
                                )}
                                <SliderField
                                    label="Width"
                                    value={settings.scale}
                                    display={`${settings.scale}%\u00A0of page`}
                                    min={5}
                                    max={100}
                                    onChange={(scale) => update({ scale })}
                                />
                            </>
                        )}
                        <SliderField
                            label="Opacity"
                            value={Math.round(settings.opacity * 100)}
                            display={`${Math.round(settings.opacity * 100)}%`}
                            min={5}
                            max={100}
                            onChange={(value) => update({ opacity: value / 100 })}
                        />
                    </SettingGroup>

                    <SettingGroup>
                        <ChoiceGroup
                            legend="Layout"
                            value={settings.layout}
                            options={[
                                { value: 'single', label: 'Once' },
                                { value: 'tile', label: 'Tiled' },
                            ]}
                            onChange={(layout) => update({ layout })}
                        />
                        {single && (
                            <div className="flex items-start gap-5">
                                <SpotPicker
                                    legend="Position"
                                    value={settings.position}
                                    spots={ALL_SPOTS}
                                    onChange={(position) => update({ position })}
                                />
                                {settings.position !== 'middle-center' && (
                                    <div className="min-w-0 flex-1 pt-7">
                                        <SliderField
                                            label="From edge"
                                            value={settings.margin}
                                            display={`${settings.margin}\u00A0pt`}
                                            min={0}
                                            max={144}
                                            step={4}
                                            onChange={(margin) => update({ margin })}
                                        />
                                    </div>
                                )}
                            </div>
                        )}
                        <ChoiceGroup<Layer>
                            legend="Layer"
                            value={settings.layer}
                            options={[
                                { value: 'over', label: 'Over content' },
                                { value: 'behind', label: 'Behind content' },
                            ]}
                            onChange={(layer) => update({ layer })}
                        />
                        {settings.layer === 'behind' && (
                            <p className="text-xs text-gray-600">
                                Scanned pages and pages with a filled background hide anything behind them. Check the
                                preview.
                            </p>
                        )}
                    </SettingGroup>

                    <SettingGroup>
                        <TextField
                            label="Pages to watermark"
                            value={settings.pages}
                            placeholder="All pages"
                            onChange={(pages) => update({ pages })}
                            error={range.ok ? null : RANGE_HINT}
                            hint="For example 1-3, 7 or 2-"
                        />
                    </SettingGroup>
                    <MoreSettings label="More settings: font, rotation">
                        {settings.mode === 'text' && (
                            <>
                                <ChoiceGroup
                                    legend="Font"
                                    value={settings.font}
                                    options={FONTS}
                                    onChange={(font) => update({ font })}
                                />
                                <SwitchField
                                    label="Bold"
                                    checked={settings.bold}
                                    onChange={(bold) => update({ bold })}
                                />
                            </>
                        )}
                        <SliderField
                            label="Rotation"
                            value={settings.rotation}
                            display={`${settings.rotation}°`}
                            min={-90}
                            max={90}
                            step={5}
                            onChange={(rotation) => update({ rotation })}
                        />
                    </MoreSettings>
                </div>
            }
        />
    );
}
