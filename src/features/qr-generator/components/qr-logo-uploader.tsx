'use client';

import { QRConfig } from '../types';
import { Label } from '@/components/ui/label';
import { UploadSimple, X } from '@phosphor-icons/react/dist/ssr';
import { Button } from '@/components/ui/button';
import { useRef, useState } from 'react';
import { toast } from 'sonner';
import { cn } from '@/lib/utils';

const MAX_LOGO_BYTES = 2 * 1024 * 1024;
import Image from 'next/image';

interface QrLogoUploaderProps {
    config: QRConfig;
    onChange: (updates: Partial<QRConfig>) => void;
}

export function QrLogoUploader({ config, onChange }: QrLogoUploaderProps) {
    const fileInputRef = useRef<HTMLInputElement>(null);

    const [isDragging, setIsDragging] = useState(false);

    const loadLogo = (file: File | undefined) => {
        if (!file) return;
        if (!file.type.startsWith('image/')) {
            toast.error('Please choose an image file (PNG, JPG or SVG).');
            return;
        }
        if (file.size > MAX_LOGO_BYTES) {
            toast.error('Logo must be 2MB or smaller.');
            return;
        }
        const reader = new FileReader();
        reader.onload = () => {
            if (typeof reader.result !== 'string') return;
            onChange({
                // A logo hides modules, so use the highest error correction level.
                level: 'H',
                imageSettings: {
                    src: reader.result,
                    height: 40,
                    width: 40,
                    excavate: true,
                    opacity: 1,
                    borderRadius: 8,
                    borderSize: 2,
                    borderColor: '#ffffff',
                },
            });
        };
        reader.onerror = () => toast.error('Could not read this image.');
        reader.readAsDataURL(file);
    };

    const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => loadLogo(e.target.files?.[0]);

    const handleDrop = (e: React.DragEvent<HTMLDivElement>) => {
        e.preventDefault();
        setIsDragging(false);
        loadLogo(e.dataTransfer.files[0]);
    };

    const removeLogo = () => {
        onChange({ imageSettings: undefined });
        if (fileInputRef.current) {
            fileInputRef.current.value = '';
        }
    };

    const updateImageSettings = (updates: Partial<NonNullable<QRConfig['imageSettings']>>) => {
        if (!config.imageSettings) return;
        onChange({
            imageSettings: {
                ...config.imageSettings,
                ...updates,
            },
        });
    };

    return (
        <div className="space-y-4">
            {!config.imageSettings?.src ? (
                <div
                    role="button"
                    tabIndex={0}
                    aria-label="Upload logo"
                    onClick={() => fileInputRef.current?.click()}
                    onKeyDown={(e) => {
                        if (e.key === 'Enter' || e.key === ' ') {
                            e.preventDefault();
                            fileInputRef.current?.click();
                        }
                    }}
                    onDragOver={(e) => {
                        e.preventDefault();
                        setIsDragging(true);
                    }}
                    onDragLeave={() => setIsDragging(false)}
                    onDrop={handleDrop}
                    className={cn(
                        'dropzone p-8 flex flex-col items-center justify-center cursor-pointer text-center focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary',
                        isDragging && 'border-primary bg-primary-50',
                    )}
                >
                    <UploadSimple className="mb-3 h-8 w-8 text-brand" weight="duotone" />
                    <p className="text-sm font-medium text-gray-700">Drop your logo here</p>
                    <p className="text-xs text-gray-600 mt-1">PNG, JPG or SVG up to 2MB</p>
                    <input
                        ref={fileInputRef}
                        type="file"
                        accept="image/*"
                        onChange={handleFileChange}
                        onClick={(e) => e.stopPropagation()}
                        className="hidden"
                    />
                </div>
            ) : (
                <div className="space-y-6">
                    <div className="flex items-center gap-4">
                        <div className="w-16 h-16 relative bg-surface rounded-xl shadow-sm border border-gray-200 flex items-center justify-center overflow-hidden">
                            <Image
                                src={config.imageSettings.src}
                                alt="Logo preview"
                                width={64}
                                height={64}
                                unoptimized
                                className="max-w-full max-h-full object-contain"
                            />
                        </div>
                        <Button
                            variant="ghost"
                            size="sm"
                            onClick={removeLogo}
                            className="ml-auto h-11 text-error-600 hover:text-error-600 hover:bg-error-50"
                        >
                            <X className="w-3 h-3 mr-1" weight="duotone" />
                            Remove
                        </Button>
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                        <div className="space-y-3">
                            <div className="space-y-1.5">
                                <div className="flex justify-between text-xs font-medium">
                                    <Label htmlFor="logo-size">Logo size</Label>
                                    <span className="text-gray-600">{config.imageSettings.width}px</span>
                                </div>
                                <input
                                    id="logo-size"
                                    type="range"
                                    min="20"
                                    max="70"
                                    value={config.imageSettings.width}
                                    onChange={(e) =>
                                        updateImageSettings({
                                            width: Number(e.target.value),
                                            height: Number(e.target.value),
                                        })
                                    }
                                    className="w-full h-1.5 bg-gray-200 rounded-lg appearance-none cursor-pointer accent-primary-600"
                                />
                            </div>

                            <div className="space-y-1.5">
                                <div className="flex justify-between text-xs font-medium">
                                    <Label htmlFor="logo-radius">Corner radius</Label>
                                    <span className="text-gray-600">{config.imageSettings.borderRadius || 0}px</span>
                                </div>
                                <input
                                    id="logo-radius"
                                    type="range"
                                    min="0"
                                    max="50"
                                    value={config.imageSettings.borderRadius || 0}
                                    onChange={(e) => updateImageSettings({ borderRadius: Number(e.target.value) })}
                                    className="w-full h-1.5 bg-gray-200 rounded-lg appearance-none cursor-pointer accent-primary-600"
                                />
                            </div>

                            <div className="space-y-1.5">
                                <div className="flex justify-between text-xs font-medium">
                                    <Label htmlFor="logo-opacity">Opacity</Label>
                                    <span className="text-gray-600">
                                        {Math.round((config.imageSettings.opacity ?? 1) * 100)}%
                                    </span>
                                </div>
                                <input
                                    id="logo-opacity"
                                    type="range"
                                    min="10"
                                    max="100"
                                    value={(config.imageSettings.opacity ?? 1) * 100}
                                    onChange={(e) => updateImageSettings({ opacity: Number(e.target.value) / 100 })}
                                    className="w-full h-1.5 bg-gray-200 rounded-lg appearance-none cursor-pointer accent-primary-600"
                                />
                            </div>
                        </div>

                        <div className="space-y-3">
                            <div className="space-y-1.5">
                                <div className="flex justify-between text-xs font-medium">
                                    <Label htmlFor="logo-border">Border size</Label>
                                    <span className="text-gray-600">{config.imageSettings.borderSize || 0}px</span>
                                </div>
                                <input
                                    id="logo-border"
                                    type="range"
                                    min="0"
                                    max="10"
                                    value={config.imageSettings.borderSize || 0}
                                    onChange={(e) => updateImageSettings({ borderSize: Number(e.target.value) })}
                                    className="w-full h-1.5 bg-gray-200 rounded-lg appearance-none cursor-pointer accent-primary-600"
                                />
                            </div>

                            <div className="space-y-1.5">
                                <Label htmlFor="logo-border-color" className="text-xs font-medium">
                                    Border color
                                </Label>
                                <div className="flex gap-2">
                                    <input
                                        id="logo-border-color"
                                        type="color"
                                        value={config.imageSettings.borderColor || '#ffffff'}
                                        onChange={(e) => updateImageSettings({ borderColor: e.target.value })}
                                        className="h-11 w-11 shrink-0 cursor-pointer rounded-xl border border-gray-300 bg-surface p-1"
                                    />
                                    <input
                                        type="text"
                                        aria-label="Border color hex"
                                        value={config.imageSettings.borderColor || '#ffffff'}
                                        onChange={(e) => updateImageSettings({ borderColor: e.target.value })}
                                        className="field min-w-0 flex-1 font-mono text-sm"
                                    />
                                </div>
                            </div>

                            <div className="flex items-center gap-2 pt-1">
                                <input
                                    type="checkbox"
                                    id="excavate"
                                    checked={config.imageSettings.excavate}
                                    onChange={(e) => updateImageSettings({ excavate: e.target.checked })}
                                    className="w-4 h-4 text-primary-600 border-gray-300 rounded focus:ring-primary-500"
                                />
                                <Label htmlFor="excavate" className="text-xs cursor-pointer">
                                    Remove dots behind logo
                                </Label>
                            </div>
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
}
