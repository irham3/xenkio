'use client';

import { QRConfig } from '../types';
import { AddFiles } from '@/components/tools/start-sheet';
import { useDropzone } from '@/lib/file-drop';
import { toast } from 'sonner';

import Image from 'next/image';
import { downscaleToPngDataUrl } from '@/lib/downscale-image';
import { CheckRow, ColorText, SliderRow } from '@/features/box-shadow/components/css-sheet';

const MAX_LOGO_EDGE = 512;

interface QrLogoUploaderProps {
    config: QRConfig;
    onChange: (updates: Partial<QRConfig>) => void;
}

export function QrLogoUploader({ config, onChange }: QrLogoUploaderProps) {
    const loadLogo = async (file: File | undefined) => {
        if (!file) return;
        if (!file.type.startsWith('image/')) {
            toast.error('Please choose an image file (PNG, JPG or SVG).');
            return;
        }
        try {
            const src = await downscaleToPngDataUrl(file, MAX_LOGO_EDGE);
            onChange({
                // A logo hides modules, so use the highest error correction level.
                level: 'H',
                imageSettings: {
                    src,
                    height: 40,
                    width: 40,
                    excavate: true,
                    opacity: 1,
                    borderRadius: 8,
                    borderSize: 2,
                    borderColor: '#ffffff',
                },
            });
        } catch {
            toast.error('Could not read this image.');
        }
    };

    // A file of another type still reaches `loadLogo`, which says what to choose instead.
    const dropzone = useDropzone({
        onDrop: (accepted, rejected) => void loadLogo(accepted[0] ?? rejected[0]?.file),
        accept: { 'image/*': [] },
        multiple: false,
    });

    const removeLogo = () => {
        onChange({ imageSettings: undefined });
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
                <div className="space-y-2">
                    <AddFiles dropzone={dropzone} label="Choose a logo" />
                    <p className="text-gray-600">PNG, JPG or SVG, placed in the middle of the code</p>
                </div>
            ) : (
                <div className="space-y-4">
                    <div className="flex items-center gap-4">
                        <Image
                            src={config.imageSettings.src}
                            alt="Logo preview"
                            width={64}
                            height={64}
                            unoptimized
                            className="size-16 object-contain"
                        />
                        <button type="button" onClick={removeLogo} aria-label="Remove logo" className="link-action">
                            Remove
                        </button>
                    </div>

                    <SliderRow
                        label="Logo size"
                        shown={`${config.imageSettings.width}px`}
                        value={config.imageSettings.width}
                        min={20}
                        max={70}
                        onChange={(v) => updateImageSettings({ width: v, height: v })}
                    />
                    <SliderRow
                        label="Corner radius"
                        shown={`${config.imageSettings.borderRadius || 0}px`}
                        value={config.imageSettings.borderRadius || 0}
                        min={0}
                        max={50}
                        onChange={(borderRadius) => updateImageSettings({ borderRadius })}
                    />
                    <SliderRow
                        label="Opacity"
                        shown={`${Math.round((config.imageSettings.opacity ?? 1) * 100)}%`}
                        value={(config.imageSettings.opacity ?? 1) * 100}
                        min={10}
                        max={100}
                        onChange={(v) => updateImageSettings({ opacity: v / 100 })}
                    />
                    <SliderRow
                        label="Border size"
                        shown={`${config.imageSettings.borderSize || 0}px`}
                        value={config.imageSettings.borderSize || 0}
                        min={0}
                        max={10}
                        onChange={(borderSize) => updateImageSettings({ borderSize })}
                    />
                    <ColorText
                        id="logo-border-color"
                        label="Border color"
                        value={config.imageSettings.borderColor || '#ffffff'}
                        onChange={(borderColor) => updateImageSettings({ borderColor })}
                    />
                    <CheckRow
                        label="Remove dots behind logo"
                        checked={!!config.imageSettings.excavate}
                        onChange={(excavate) => updateImageSettings({ excavate })}
                    />
                </div>
            )}
        </div>
    );
}
