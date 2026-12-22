'use client';

import { StartSheet } from '@/components/tools/start-sheet';
import { FaviconScene } from './favicon-scene';
import React from 'react';
import { useFaviconGenerator } from '../hooks/use-favicon-generator';
import { FaviconSettings } from '../types';
import { Card } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Slider } from '@/components/ui/slider';
import { Switch } from '@/components/ui/switch';
import { Label } from '@/components/ui/label';
import {
    DownloadSimple,
    ArrowsCounterClockwise,
    ImageSquare as PhosphorImage,
    Check,
    Monitor,
    DeviceMobile,
    AppleLogo,
} from '@phosphor-icons/react/dist/ssr';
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
        reset,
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
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
                {file ? (
                    <>
                        {/* Configuration Sidebar - 4 cols */}
                        <div className="order-2 lg:order-1 lg:col-span-4 space-y-6">
                            <Card className="p-6">
                                <div className="flex items-center gap-2 mb-6">
                                    <h2 className="text-lg font-semibold text-ink">Customization</h2>
                                </div>

                                <div className="space-y-8">
                                    {/* Border Radius */}
                                    <div className="space-y-4">
                                        <div className="flex justify-between items-center">
                                            <Label
                                                id="favicon-radius-label"
                                                className="text-sm font-medium text-gray-700"
                                            >
                                                Border radius
                                            </Label>
                                            <span className="text-xs font-mono text-gray-600 bg-gray-50 px-1.5 py-0.5 rounded">
                                                {settings.borderRadius}%
                                            </span>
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
                                    <div className="space-y-4">
                                        <div className="flex justify-between items-center">
                                            <Label
                                                id="favicon-padding-label"
                                                className="text-sm font-medium text-gray-700"
                                            >
                                                Padding
                                            </Label>
                                            <span className="text-xs font-mono text-gray-600 bg-gray-50 px-1.5 py-0.5 rounded">
                                                {settings.padding}%
                                            </span>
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
                                        <Label className="text-sm font-medium text-gray-700">Background</Label>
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
                                                            backgroundSize:
                                                                color === 'transparent' ? '10px 10px' : 'auto',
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

                                    <hr className="border-gray-200" />

                                    {/* Inclusion Toggles */}
                                    <div className="space-y-4">
                                        <div className="flex items-center justify-between">
                                            <div className="flex items-center gap-2">
                                                <AppleLogo weight="bold" className="w-4 h-4 text-gray-500" />
                                                <Label htmlFor="favicon-apple" className="text-sm text-gray-600">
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
                                                <DeviceMobile weight="bold" className="w-4 h-4 text-gray-500" />
                                                <Label htmlFor="favicon-android" className="text-sm text-gray-600">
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
                                                <Monitor weight="bold" className="w-4 h-4 text-gray-500" />
                                                <Label htmlFor="favicon-ico" className="text-sm text-gray-600">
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
                            </Card>
                        </div>

                        {/* Main Viewport - 8 cols */}
                        <div className="order-1 lg:order-2 lg:col-span-8 space-y-6 lg:sticky lg:top-24 lg:self-start lg:max-h-[calc(100vh-7rem)] lg:overflow-y-auto">
                            <Card className="overflow-hidden h-fit min-h-100 flex flex-col">
                                {/* Toolbar */}
                                <div className="p-4 border-b border-gray-200 flex flex-wrap items-center justify-between gap-2">
                                    <div className="flex items-center gap-3">
                                        <PhosphorImage weight="bold" className="w-5 h-5 text-brand" />
                                        <span className="font-medium text-ink truncate max-w-50">{file.name}</span>
                                    </div>
                                    <div className="flex items-center gap-2">
                                        <Button
                                            variant="ghost"
                                            size="sm"
                                            onClick={reset}
                                            className="text-gray-600 hover:text-error-600"
                                        >
                                            <ArrowsCounterClockwise weight="bold" className="w-4 h-4 mr-2" />
                                            Change
                                        </Button>
                                        {!result && (
                                            <Button size="sm" onClick={generateFavicons} disabled={isProcessing}>
                                                {isProcessing ? 'Processing...' : 'Generate favicons'}
                                            </Button>
                                        )}
                                    </div>
                                </div>

                                {/* Preview Area */}
                                <div className="flex-1 bg-gray-50 p-8 flex flex-col items-center justify-center gap-8 relative overflow-hidden">
                                    {!result ? (
                                        <div className="relative z-10 flex flex-col items-center space-y-6">
                                            <div className="relative group">
                                                <div
                                                    className="relative w-48 h-48 panel flex items-center justify-center p-4"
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
                                        <div className="w-full h-full overflow-y-auto scrollbar-themed p-4">
                                            <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-6">
                                                {result.files.map((f) => (
                                                    <div key={f.name} className="flex flex-col items-center gap-3">
                                                        <div className="w-24 h-24 bg-surface rounded-xl shadow-soft border border-gray-200 flex items-center justify-center p-2 group hover:border-primary/30 transition-colors">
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
                                                            <p className="text-xs font-semibold text-gray-700 truncate w-24 px-1">
                                                                {f.name}
                                                            </p>
                                                            <p className="text-xs text-gray-600 font-mono">
                                                                {f.width}x{f.height}
                                                            </p>
                                                            <Button
                                                                variant="outline"
                                                                size="sm"
                                                                onClick={() => saveAs(f.blob, f.name)}
                                                                aria-label={`Download ${f.name}`}
                                                            >
                                                                <DownloadSimple weight="bold" className="mr-1 size-4" />
                                                                Save
                                                            </Button>
                                                        </div>
                                                    </div>
                                                ))}
                                            </div>
                                        </div>
                                    )}
                                </div>

                                {/* Footer Action */}
                                {result && (
                                    <div className="p-6 border-t border-gray-200 flex flex-col md:flex-row items-center justify-between gap-4">
                                        <div className="flex items-center gap-2 text-brand font-medium">
                                            <div className="w-6 h-6 bg-primary/10 rounded-full flex items-center justify-center">
                                                <Check weight="bold" className="w-3 h-3" />
                                            </div>
                                            <span>{result.files.length} icons generated</span>
                                        </div>
                                        <div className="flex flex-wrap gap-3 w-full md:w-auto">
                                            <Button
                                                variant="outline"
                                                size="lg"
                                                onClick={reset}
                                                className="flex-1 md:flex-none"
                                            >
                                                Restart
                                            </Button>
                                            <Button size="lg" onClick={downloadZip} className="flex-1 md:flex-none">
                                                <DownloadSimple weight="bold" className="w-5 h-5 mr-3" />
                                                Download pack (ZIP)
                                            </Button>
                                        </div>
                                    </div>
                                )}
                            </Card>
                        </div>
                    </>
                ) : (
                    <div className="lg:col-span-12">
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
                        'order-3 grid grid-cols-1 gap-6 md:grid-cols-2',
                        file ? 'lg:col-span-8 lg:col-start-5' : 'lg:col-span-12',
                    )}
                >
                    <div className="space-y-3">
                        <h2 className="text-lg font-semibold text-ink">In the ZIP</h2>
                        <ul className="list-disc space-y-1 pl-5 text-sm text-gray-600">
                            <li>PNG icons at 16 and 32 px</li>
                            <li>Apple touch icon at 180 px</li>
                            <li>Android icons at 192 and 512 px, with site.webmanifest</li>
                            <li>favicon.ico with 16, 32 and 48 px</li>
                            <li>head-snippet.html with the link tags</li>
                        </ul>
                    </div>
                    <div className="space-y-3 border-t border-dashed border-gray-300 pt-4 md:border-t-0 md:border-l md:pt-0 md:pl-6">
                        <h2 className="text-lg font-semibold text-ink">Before you ship</h2>
                        <p className="text-sm text-gray-600 leading-relaxed">
                            Replace the placeholder app name in site.webmanifest. A transparent background becomes white
                            on the Apple touch icon.
                        </p>
                    </div>
                </div>
            </div>
        </div>
    );
}
