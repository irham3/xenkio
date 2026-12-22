'use client';

import { AddFiles, StartSheet } from '@/components/tools/start-sheet';
import { FaviconScene } from './favicon-scene';
import React from 'react';
import { useFaviconGenerator } from '../hooks/use-favicon-generator';
import { FaviconSettings } from '../types';
import { Slider } from '@/components/ui/slider';
import { Switch } from '@/components/ui/switch';
import { Label } from '@/components/ui/label';
import { DownloadSimple } from '@phosphor-icons/react/dist/ssr';
import { useDropzone, type FileRejection } from '@/lib/file-drop';
import { toast } from 'sonner';
import { cn } from '@/lib/utils';
import Image from 'next/image';
import { saveAs } from 'file-saver';

export function FaviconGenerator() {
    const {
        file,
        previewUrl,
        isProcessing,
        result,
        settings,
        setSettings,
        handleFileChange,
        generateFavicons,
        downloadZip,
    } = useFaviconGenerator();

    const onDrop = React.useCallback(
        (acceptedFiles: File[], rejected: FileRejection[]) => {
            if (acceptedFiles.length > 0) {
                handleFileChange(acceptedFiles[0]);
            } else if (rejected.length > 0) {
                toast.error('Please choose a single PNG, JPG, WebP or SVG image');
            }
        },
        [handleFileChange],
    );

    const dropzone = useDropzone({
        onDrop,
        accept: {
            'image/png': ['.png'],
            'image/jpeg': ['.jpg', '.jpeg'],
            'image/webp': ['.webp'],
            'image/svg+xml': ['.svg'],
        },
        maxFiles: 1,
    });

    const updateSetting = <K extends keyof FaviconSettings>(key: K, value: FaviconSettings[K]) => {
        setSettings((prev) => ({ ...prev, [key]: value }));
    };

    return (
        <div className="w-full">
            <div className="grid grid-cols-1 items-start gap-x-10 gap-y-8 min-[54rem]:grid-cols-[19rem_minmax(0,1fr)]">
                {file ? (
                    <>
                        {/* Configuration Sidebar - 4 cols */}
                        <div className="order-2 min-w-0 space-y-6 min-[54rem]:order-1">
                            <h2 className="text-xl font-semibold text-ink">Customization</h2>

                            <div className="space-y-6">
                                {/* Border Radius */}
                                <div className="space-y-2">
                                    <div className="flex justify-between items-center">
                                        <Label id="favicon-radius-label" className="text-base text-ink">
                                            Border radius
                                        </Label>
                                        <span className="text-ink tabular-nums">{settings.borderRadius}%</span>
                                    </div>
                                    <Slider
                                        value={[settings.borderRadius]}
                                        onValueChange={([val]) => updateSetting('borderRadius', val)}
                                        max={50}
                                        step={1}
                                        aria-labelledby="favicon-radius-label"
                                        className="cursor-pointer"
                                    />
                                </div>

                                {/* Padding */}
                                <div className="space-y-2">
                                    <div className="flex justify-between items-center">
                                        <Label id="favicon-padding-label" className="text-base text-ink">
                                            Padding
                                        </Label>
                                        <span className="text-ink tabular-nums">{settings.padding}%</span>
                                    </div>
                                    <Slider
                                        value={[settings.padding]}
                                        onValueChange={([val]) => updateSetting('padding', val)}
                                        max={40}
                                        step={1}
                                        aria-labelledby="favicon-padding-label"
                                        className="cursor-pointer"
                                    />
                                </div>

                                {/* Background Color */}
                                <div className="space-y-4">
                                    <Label className="text-base text-ink">Background</Label>
                                    <div className="flex flex-wrap gap-2">
                                        {['transparent', '#ffffff', '#000000', '#0ea5e9', '#f97316', '#22c55e'].map(
                                            (color) => (
                                                <button
                                                    key={color}
                                                    type="button"
                                                    aria-label={
                                                        color === 'transparent'
                                                            ? 'Transparent background'
                                                            : `Background ${color}`
                                                    }
                                                    aria-pressed={settings.backgroundColor === color}
                                                    onClick={() => updateSetting('backgroundColor', color)}
                                                    className={cn(
                                                        'w-11 h-11 rounded-full border border-gray-200 transition',
                                                        settings.backgroundColor === color &&
                                                            'ring-2 ring-primary ring-offset-2',
                                                    )}
                                                    style={{
                                                        backgroundColor: color === 'transparent' ? 'white' : color,
                                                        backgroundImage:
                                                            color === 'transparent'
                                                                ? 'linear-gradient(45deg, #ccc 25%, transparent 25%), linear-gradient(-45deg, #ccc 25%, transparent 25%), linear-gradient(45deg, transparent 75%, #ccc 75%), linear-gradient(-45deg, transparent 75%, #ccc 75%)'
                                                                : 'none',
                                                        backgroundSize: color === 'transparent' ? '10px 10px' : 'auto',
                                                        backgroundPosition:
                                                            color === 'transparent'
                                                                ? '0 0, 0 5px, 5px -5px, -5px 0px'
                                                                : 'auto',
                                                    }}
                                                    title={color}
                                                />
                                            ),
                                        )}
                                    </div>
                                </div>

                                <hr className="border-dashed border-gray-300" />

                                {/* Inclusion Toggles */}
                                <div className="space-y-4">
                                    <div className="flex items-center justify-between">
                                        <div className="flex items-center gap-2">
                                            <Label htmlFor="favicon-apple" className="text-base text-ink">
                                                iOS icons
                                            </Label>
                                        </div>
                                        <Switch
                                            id="favicon-apple"
                                            checked={settings.includeApple}
                                            onCheckedChange={(val) => updateSetting('includeApple', val)}
                                        />
                                    </div>
                                    <div className="flex items-center justify-between">
                                        <div className="flex items-center gap-2">
                                            <Label htmlFor="favicon-android" className="text-base text-ink">
                                                Android icons
                                            </Label>
                                        </div>
                                        <Switch
                                            id="favicon-android"
                                            checked={settings.includeAndroid}
                                            onCheckedChange={(val) => updateSetting('includeAndroid', val)}
                                        />
                                    </div>
                                    <div className="flex items-center justify-between">
                                        <div className="flex items-center gap-2">
                                            <Label htmlFor="favicon-ico" className="text-base text-ink">
                                                Desktop ICO
                                            </Label>
                                        </div>
                                        <Switch
                                            id="favicon-ico"
                                            checked={settings.includeMS}
                                            onCheckedChange={(val) => updateSetting('includeMS', val)}
                                        />
                                    </div>
                                </div>
                            </div>
                        </div>

                        {/* Main Viewport */}
                        <div className="order-1 min-w-0 space-y-5 min-[54rem]:order-2">
                            <p className="truncate text-xl font-semibold text-ink">
                                {result ? `${result.files.length} icons made from ${file.name}` : file.name}
                            </p>
                            {!result ? (
                                <div className="flex justify-center py-6">
                                    <div className="relative group">
                                        <div
                                            className="relative flex size-64 items-center justify-center p-4 shadow-soft bg-[url('/transparent-grid.svg')]"
                                            style={{
                                                borderRadius: `${settings.borderRadius}%`,
                                                padding: `${settings.padding}%`,
                                                backgroundColor:
                                                    settings.backgroundColor === 'transparent'
                                                        ? undefined
                                                        : settings.backgroundColor,
                                            }}
                                        >
                                            <div className="w-full h-full relative">
                                                {previewUrl && (
                                                    <Image
                                                        src={previewUrl}
                                                        alt={`Favicon preview of ${file.name}`}
                                                        fill
                                                        unoptimized
                                                        className="object-contain"
                                                    />
                                                )}
                                            </div>
                                        </div>
                                    </div>
                                </div>
                            ) : (
                                <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-6">
                                    {result.files.map((f) => (
                                        <div key={f.name} className="flex flex-col items-center gap-3">
                                            <div className="flex size-24 items-center justify-center p-2 bg-[url('/transparent-grid.svg')]">
                                                <div className="relative overflow-hidden w-full h-full flex items-center justify-center">
                                                    <Image
                                                        src={f.url}
                                                        alt={f.name}
                                                        width={96}
                                                        height={96}
                                                        unoptimized
                                                        className="max-w-full max-h-full object-contain"
                                                    />
                                                </div>
                                            </div>
                                            <div className="text-center space-y-1">
                                                <p className="w-28 truncate font-medium text-ink">{f.name}</p>
                                                <p className="text-gray-600 tabular-nums">
                                                    {f.width}x{f.height}
                                                </p>
                                                <button
                                                    type="button"
                                                    className="link-action"
                                                    onClick={() => saveAs(f.blob, f.name)}
                                                    aria-label={`Download ${f.name}`}
                                                >
                                                    Save
                                                </button>
                                            </div>
                                        </div>
                                    ))}
                                </div>
                            )}
                            <div className="flex flex-wrap items-center gap-x-5 gap-y-2">
                                {result ? (
                                    <button type="button" className="btn-primary" onClick={downloadZip}>
                                        <DownloadSimple weight="bold" className="size-4" />
                                        Download pack (ZIP)
                                    </button>
                                ) : (
                                    <button
                                        type="button"
                                        className="btn-primary"
                                        onClick={generateFavicons}
                                        disabled={isProcessing}
                                    >
                                        {isProcessing ? 'Processing…' : 'Generate favicons'}
                                    </button>
                                )}
                                <AddFiles dropzone={dropzone} label="Choose another logo" />
                            </div>
                        </div>
                    </>
                ) : (
                    <div className="min-[54rem]:col-span-2">
                        <StartSheet
                            dropzone={dropzone}
                            title="Drop your logo here"
                            hint="PNG, JPG, WebP or SVG. A square picture works best"
                            action="Choose a logo"
                            inputLabel="Upload logo"
                            scene={<FaviconScene />}
                            onFiles={([logo]) => handleFileChange(logo)}
                            sample={{ label: 'Try a NASA photo', files: ['photo'] }}
                        />
                    </div>
                )}

                {/* SEO / Info Section */}
                <div
                    className={cn(
                        'order-3 grid grid-cols-1 gap-6 border-t border-dashed border-gray-300 pt-5 md:grid-cols-2',
                        file ? 'min-[54rem]:col-start-2' : 'min-[54rem]:col-span-2',
                    )}
                >
                    <div className="space-y-3">
                        <h2 className="text-lg font-semibold text-ink">In the ZIP</h2>
                        <ul className="list-disc space-y-1 pl-5 text-gray-600">
                            <li>PNG icons at 16 and 32 px</li>
                            <li>Apple touch icon at 180 px</li>
                            <li>Android icons at 192 and 512 px, with site.webmanifest</li>
                            <li>favicon.ico with 16, 32 and 48 px</li>
                            <li>head-snippet.html with the link tags</li>
                        </ul>
                    </div>
                    <div className="space-y-3 border-t border-dashed border-gray-300 pt-4 md:border-t-0 md:border-l md:pt-0 md:pl-6">
                        <h2 className="text-lg font-semibold text-ink">Before you ship</h2>
                        <p className="leading-relaxed text-gray-600">
                            Replace the placeholder app name in site.webmanifest. A transparent background becomes white
                            on the Apple touch icon.
                        </p>
                    </div>
                </div>
            </div>
        </div>
    );
}
